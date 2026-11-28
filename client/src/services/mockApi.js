import { seedMockData } from './mockData';

const KEY = 'panel_mock_db_v1';
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seeded = seedMockData();
  localStorage.setItem(KEY, JSON.stringify(seeded));
  return seeded;
};
const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));
const nextId = (arr) => arr.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;

const ok = (data, extra = {}) => ({ data: { success: true, data, ...extra } });
const err = (status, message) => {
  const e = new Error(message); e.response = { status, data: { success: false, message } }; throw e;
};

const withPerms = (db, user) => {
  const perms = db.permissions.filter((p) => p.role_id === user.role_id);
  const permissions = perms.reduce((a, p) => { a[p.module] = { can_view:!!p.can_view, can_add:!!p.can_add, can_edit:!!p.can_edit, can_delete:!!p.can_delete, can_publish:!!p.can_publish, can_sort:!!p.can_sort, can_export:!!p.can_export }; return a; }, {});
  const role = db.roles.find((r) => r.id === user.role_id);
  return { ...user, role: role ? { id: role.id, name: role.name, description: role.description } : null, permissions };
};

export async function mockRequest(config) {
  await delay();
  const db = load();
  const method = (config.method || 'get').toLowerCase();
  const url = String(config.url || '').replace(/^https?:\/\/[^/]+/, '');
  const path = url.split('?')[0];
  const body = config.data && typeof config.data === 'string' ? JSON.parse(config.data) : (config.data || {});
  const token = localStorage.getItem('authToken');
  const authed = token === 'mock-token';

  if (path === '/auth/login' && method === 'post') {
    const { username, email, password } = body;
    const login = username || email;
    const user = db.users.find((u) => (u.username === login || u.email === login) && u.password === password && u.status === 1 && !u.deleted_at);
    if (!user) err(401, 'KullanÄ±cÄ± adÄ± veya ÅŸifre hatalÄ±.');
    const full = withPerms(db, user);
    return ok(null, { token: 'mock-token', user: { id: full.id, first_name: full.first_name, last_name: full.last_name, username: full.username, email: full.email, role: full.role, permissions: full.permissions, avatar: full.avatar, status: full.status }, message: 'GiriÅŸ baÅŸarÄ±lÄ±.' });
  }
  if (path === '/auth/me' && method === 'get') {
    if (!authed) err(401, 'Unauthorized');
    return ok(null, { user: withPerms(db, db.users[0]) });
  }
  if (path === '/auth/logout' && method === 'post') return ok(null, { message: 'Ã‡Ä±kÄ±ÅŸ yapÄ±ldÄ±.' });

  if (!authed && path.startsWith('/admin')) err(401, 'Unauthorized');

  const list = (key, filter) => ok((db[key] || []).filter(filter || (()=>true)));
  const byId = (key) => Number(path.split('/').pop());
  const softDel = (key, id) => { const it = db[key].find(x=>x.id===id); if(it){it.deleted_at=now(); save(db);} return ok(null,{message:'Silindi'}); };

  if (path === '/admin/settings' && method === 'get') return ok({ siteSettings: db.site_settings, socialMedia: db.social_media, formSettings: db.form_settings });
  if (path === '/admin/settings' && method === 'put') {
    for (const s of (body.settings||[])) {
      const ex = db.site_settings.find(x=>x.key_name===s.key_name);
      if (ex) { ex.key_value = String(s.key_value ?? ''); ex.group_name = s.group_name || ex.group_name; }
      else db.site_settings.push({ id: nextId(db.site_settings), key_name: s.key_name, key_value: String(s.key_value ?? ''), group_name: s.group_name || 'general' });
    }
    save(db); return ok(null,{message:'Ayarlar kaydedildi.'});
  }
  if (path.startsWith('/admin/settings/social') && method === 'post') { db.social_media.push({id:nextId(db.social_media), ...body}); save(db); return ok(null,{message:'Eklendi'}); }
  if (path.match(/\/admin\/settings\/social\/\d+/) && method === 'put') { const id=byId(); Object.assign(db.social_media.find(x=>x.id===id)||{}, body); save(db); return ok(null,{message:'GÃ¼ncellendi'}); }
  if (path.match(/\/admin\/settings\/social\/\d+/) && method === 'delete') { db.social_media=db.social_media.filter(x=>x.id!==byId()); save(db); return ok(null,{message:'Silindi'}); }
  if (path === '/admin/settings/social/reorder' && method === 'put') { (body.items||[]).forEach(it=>{const r=db.social_media.find(x=>x.id===Number(it.id)); if(r) r.sort_order=it.order_no;}); save(db); return ok(null,{message:'SÄ±ralandÄ±'}); }

  if (path === '/admin/dashboard' && method === 'get') {
    const sum = { pages_count:db.pages.length, branches_count:db.branches.length, unread_messages_count:db.contact_messages.filter(m=>!m.is_read).length, users_count:db.users.length, subscribers_count:db.newsletter.length, media_count:db.media_library.length, slider_count:db.sliders.length, gallery_count:db.gallery_photos.length, total_messages_count:db.contact_messages.length, inbox_count:db.contact_messages.filter(m=>!m.is_read&&!m.is_archived).length, archived_messages_count:db.contact_messages.filter(m=>m.is_archived).length, messages_today:0, active_users_count:db.users.filter(u=>u.status===1).length, total_activities:db.activity_logs.length, activities_today:0, languages_count:1, departments_count:db.departments.length, bank_accounts_count:db.bank_accounts.length, categories_count:db.categories.length, form_count:db.form_settings.length };
    return ok({ summary: sum, recentActivities: db.activity_logs.slice(-10).reverse(), usersByRole: [{role_name:'Super Admin',count:db.users.length}], messagesByWeek:[], messagesByMonth:[], activitiesByModule:[], messagesByType:[], recentMessages: db.contact_messages.slice(-6).reverse() });
  }

  const crud = (base, key) => {
    if (path === base && method === 'get') return list(key, x=>!x.deleted_at);
    if (path === `${base}/trash` && method === 'get') return list(key, x=>!!x.deleted_at);
    if (path === base && method === 'post') { const item={id:nextId(db[key]), ...body, status: body.status ?? 1, deleted_at:null, created_at:now()}; db[key].push(item); save(db); return ok(item,{message:'OluÅŸturuldu'}); }
    const m = path.match(new RegExp(`^${base}/(\\d+)$`));
    if (m && method === 'put') { const id=+m[1]; const it=db[key].find(x=>x.id===id); if(!it) err(404,'BulunamadÄ±'); Object.assign(it, body); save(db); return ok(it,{message:'GÃ¼ncellendi'}); }
    if (m && method === 'delete') { return softDel(key, +m[1]); }
    const r = path.match(new RegExp(`^${base}/(\\d+)/restore$`));
    if (r && method === 'post') { const it=db[key].find(x=>x.id===+r[1]); if(it) it.deleted_at=null; save(db); return ok(null,{message:'Geri alÄ±ndÄ±'}); }
    const p = path.match(new RegExp(`^${base}/(\\d+)/purge$`));
    if (p && method === 'delete') { db[key]=db[key].filter(x=>x.id!==+p[1]); save(db); return ok(null,{message:'KalÄ±cÄ± silindi'}); }
    const s = path.match(new RegExp(`^${base}/(\\d+)/status$`));
    if (s && method === 'put') { const it=db[key].find(x=>x.id===+s[1]); if(it) it.status = body.status ?? body.active ?? it.status; save(db); return ok(null,{message:'Durum gÃ¼ncellendi'}); }
    if (path === `${base}/reorder` && method === 'put') { (body.items||[]).forEach(it=>{const r=db[key].find(x=>x.id===Number(it.id)); if(r) r.sort_order = it.sort_order ?? it.order_no;}); save(db); return ok(null,{message:'SÄ±ralandÄ±'}); }
    return null;
  };

  for (const [base,key] of [['/admin/branches','branches'],['/admin/bank-accounts','bank_accounts'],['/admin/pages','pages'],['/admin/sliders','sliders'],['/admin/gallery/photos','gallery_photos'],['/admin/users','users'],['/admin/roles','roles']]) {
    const r = crud(base,key); if (r) return r;
  }

  if (path === '/admin/pages/stats' && method === 'get') return ok({ total: db.pages.length });
  if (path === '/admin/activity-logs' && method === 'get') return ok(db.activity_logs);
  if (path.startsWith('/admin/forms') && method === 'get') return ok(db.form_settings);
  if (path === '/admin/media/upload' && method === 'post') return ok({ url: '', path: '' }, { message: 'Demo modda upload devre dÄ±ÅŸÄ±' });
  if (path.startsWith('/admin/messages') && method === 'get') return ok(db.contact_messages);

  // generic fallback for unhandled admin GETs to keep UI rendering
  if (method === 'get') return ok([]);
  return ok(null, { message: 'Demo modda kaydedildi (kalÄ±cÄ± deÄŸil).' });
}



