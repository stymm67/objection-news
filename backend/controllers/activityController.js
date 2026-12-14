import { supabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/helpers.js';

export const getActivity = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  res.json({
    success: true,
    data: (data || []).map((a) => ({
      id: a.id, actor: a.actor_name, action: a.action, entityType: a.entity_type,
      entityName: a.entity_name, createdAt: a.created_at
    }))
  });
});
