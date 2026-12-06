// Combines a TanStack Form field's validation errors (shown once the field is touched or the
// form was submitted) with an optional error from the server, in the shape <FieldError> expects.

type FieldMeta = { isTouched: boolean; isValid: boolean; errors: unknown[] }
type FieldErrorItem = { message?: string } | undefined

export function fieldErrors(meta: FieldMeta, serverError?: string | null) {
  const client = meta.isTouched && !meta.isValid ? (meta.errors as FieldErrorItem[]) : []
  const errors: FieldErrorItem[] = serverError ? [...client, { message: serverError }] : client
  return { invalid: errors.length > 0, errors }
}
