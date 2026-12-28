import { getSupabaseClient } from './supabase'

export async function getProfiles() {
  const { data, error } = await getSupabaseClient()
    .from('profiles')
    .select('*')
    .order('name')

  if (error) {
    throw error
  }

  return data
}

export async function getEventSettings() {
  const { data, error } = await getSupabaseClient()
    .from('event_settings')
    .select('*')
    .eq('id', 1)
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function getVisibleLetters() {
  const { data, error } = await getSupabaseClient()
    .from('letters')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return data
}
