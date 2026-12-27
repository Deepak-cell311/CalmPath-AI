// The backend verifies signed tokens and determines account scope. The client
// never decodes a token to infer identity or sends a user/facility ID filter.
type SessionOptions = {
  baseUrl: string
  storage: Pick<Storage, "getItem" | "removeItem">
  onSessionExpired: () => void
  signal?: AbortSignal
}

export class SessionApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = "SessionApiError"
  }
}

function sessionExpired(options: SessionOptions, token: string | null) {
  // A delayed 401 from a previous login must not erase a newly issued token.
  if (options.storage.getItem("authToken") === token) {
    options.storage.removeItem("authToken")
    options.storage.removeItem("user")
    options.onSessionExpired()
  }
  throw new SessionApiError("Session expired. Please sign in again.", 401)
}

async function signedRequest(options: SessionOptions, endpoint: string, method = "GET") {
  const token = options.storage.getItem("authToken")
  if (!token) sessionExpired(options, token)
  const base = new URL(options.baseUrl)
  if (!["http:", "https:"].includes(base.protocol) || base.username || base.password) {
    throw new SessionApiError("Backend configuration is invalid.", 0)
  }
  const response = await fetch(new URL(endpoint, base), {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    credentials: "omit",
    redirect: "error",
    cache: "no-store",
    signal: options.signal,
  })
  if (response.status === 401) sessionExpired(options, token)
  if (options.storage.getItem("authToken") !== token) {
    throw new SessionApiError("Session changed. Please try again.", 401)
  }
  if (!response.ok) {
    throw new SessionApiError(response.status === 403 ? "Access denied." :
      response.status === 404 ? "Record unavailable." : "Unable to complete request.", response.status)
  }
  return response
}

export async function verifySignedSession(options: SessionOptions) {
  const response = await signedRequest(options, "/api/auth/user-token")
  const user = await response.json()
  if (!user || typeof user.id !== "string" || !user.id) {
    throw new SessionApiError("Invalid account response.", 502)
  }
  return user
}

export type ScopedPatient = {
  id: number
  firstName?: string
  lastName?: string
  status?: string
  roomNumber?: string
}

export async function loadScopedDashboard(options: SessionOptions) {
  const response = await signedRequest(options, "/api/patients")
  const patients: unknown = await response.json()
  if (!Array.isArray(patients) ||
    !patients.every(patient => patient && typeof patient === "object" &&
      Number.isSafeInteger(patient.id) && patient.id > 0)) {
    throw new SessionApiError("Invalid patient list response.", 502)
  }
  // Old analytics returned global data before the backend hardening release.
  // Derive status counts only from the signed, server-scoped patient list.
  return {
    patients: patients as ScopedPatient[],
    totalPatients: patients.length,
    positiveStatusPatients: patients.filter(patient => ["ok", "good"].includes(patient.status)).length,
  }
}

function validateResource(kind: "reminders" | "medications", id: number) {
  if (!["reminders", "medications"].includes(kind) || !Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
    throw new SessionApiError("Invalid record.", 400)
  }
}

export async function listScopedResources<T>(options: SessionOptions, kind: "reminders" | "medications", patientId: number): Promise<T[]> {
  validateResource(kind, patientId)
  const response = await signedRequest(options, `/api/patients/${patientId}/${kind}`)
  const records: unknown = await response.json()
  if (!Array.isArray(records) || !records.every(record => record && typeof record === "object" &&
      Number.isSafeInteger(record.id) && record.id > 0)) {
    throw new SessionApiError("Invalid record list response.", 502)
  }
  return records as T[]
}

export async function deleteScopedResource(options: SessionOptions, kind: "reminders" | "medications", id: number) {
  validateResource(kind, id)
  // A DELETE can return a 204 without JSON; remove local data only on success.
  await signedRequest(options, `/api/${kind}/${id}`, "DELETE")
}
