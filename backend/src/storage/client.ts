import { createClient } from '@supabase/supabase-js'

// The storage modules are the only places that know about the database.
// The secret key stays in the backend; it must never reach the browser.
export const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!)

// Postgres reports this code when a primary key or unique value already exists.
export const DUPLICATE_KEY = '23505'

// Every query returns { data, error }; this turns an error into an exception.
export function check<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message)
  return data
}

// For queries that return a list: without an error, the list is always there.
export function checkList<T>(result: { data: T[] | null; error: { message: string } | null }) {
  return check(result) ?? []
}
