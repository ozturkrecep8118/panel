const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

export const seedMockData = () => ({
  users: [{
    id: 1, role_id: 1, branch_id: null, department_id: null,
    first_name: 'Admin', last_name: 'User', username: 'admin',
    email: 'admin@panel.local', phone: '', password: 'Admin1234!',
    avatar: null, status: 1, deleted_at: null,
    role_name: 'Super Admin', role_description: 'Tam yetki', created_at: now()
  }],
  roles: [{ id: 1, name: 'Super Admin', description: 'Tam yetki', is_system: 1, user_count: 1 }],
  permissions: ['dashboard','content','media','forms','messages','settings','users','roles','logs'].map((m, i) => ({
    id: i + 1, role_id: 1, module: m,
    can_view: 1, can_add: 1, can_edit: 1, can_delete: 1, can_publish: 1, can_sort: 1, can_export: 1
  })),
  site_settings: [
    { id: 1, key_name: 'site_title', key_value: 'Panel', group_name: 'general' },
    { id: 2, key_name: 'site_description', key_value: 'Yönetim Paneli', group_name: 'general' },
    { id: 3, key_name: 'theme_primary_color', key_value: '#6366f1', group_name: 'theme' }
  ],
  social_media: [],
  form_settings: [{ id: 1, form_name: 'İletişim Formu', form_code: 'contact', to_email: 'admin@panel.local', cc: '', bcc: '', sender_name: 'Panel', status: 1 }],
  pages: [], branches: [], departments: [], bank_accounts: [], sliders: [], gallery_photos: [],
  contact_messages: [], hr_applications: [], newsletter: [], activity_logs: [], media_library: [],
  categories: []
});
