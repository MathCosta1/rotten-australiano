import { createClient } from '@supabase/supabase-js'
import { supabaseUrl, supabaseKey } from './supabase-config.js'

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { storageKey: 'rotten-australiano:session' },
})
const table = 'rotten_australiano_ratings'

export const auth = supabase.auth

export async function saveRating(title, name, scores) {
  const { error } = await supabase.rpc('rotten_australiano_publish_rating', {
    p_film_title: title,
    p_reviewer_name: name,
    p_scores: scores,
  })
  if (error) throw error
}

export async function loadRatings(signal) {
  const ratings = []
  const pageSize = 200
  let lastId = 0
  while (true) {
    const { data, error } = await supabase.from(table)
      .select('id,film_title,reviewer_name,average')
      .gt('id', lastId)
      .order('id')
      .limit(pageSize)
      .abortSignal(signal)
    if (error) throw error

    for (const row of data) {
      ratings.push({ id: row.id, title: row.film_title, name: row.reviewer_name, average: row.average })
    }
    if (data.length < pageSize) return ratings
    lastId = data.at(-1).id
  }
}

export async function ownRatingIds(signal) {
  const { data, error } = await supabase.rpc('rotten_australiano_own_rating_ids').abortSignal(signal)
  if (error) throw error
  return new Set(data)
}

export async function deleteRating(id) {
  const { error } = await supabase.rpc('rotten_australiano_delete_rating', { p_id: id })
  if (error) throw error
}
