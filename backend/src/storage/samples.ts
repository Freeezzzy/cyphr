import { check, supabase } from './client.js'

// The recorded sounds of the presets: private Storage, bucket presets, one file per sound under its id.
export async function sampleFile(id: string) {
  return check(await supabase.storage.from('presets').download(id))!
}
