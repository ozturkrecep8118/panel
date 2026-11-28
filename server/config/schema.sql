CREATE DATABASE IF NOT EXISTS cork_admin CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cork_admin;

CREATE TABLE IF NOT EXISTS languages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(10) NOT NULL,
  name VARCHAR(100) NOT NULL,
  flag VARCHAR(100) NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_languages_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  description TEXT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS permissions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id INT UNSIGNED NOT NULL,
  module VARCHAR(100) NOT NULL,
  can_view TINYINT(1) NOT NULL DEFAULT 0,
  can_add TINYINT(1) NOT NULL DEFAULT 0,
  can_edit TINYINT(1) NOT NULL DEFAULT 0,
  can_delete TINYINT(1) NOT NULL DEFAULT 0,
  can_publish TINYINT(1) NOT NULL DEFAULT 0,
  can_sort TINYINT(1) NOT NULL DEFAULT 0,
  can_export TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_permissions_role_id (role_id),
  CONSTRAINT fk_permissions_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uq_permissions_role_module (role_id, module)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS branches (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(200) NOT NULL,
  image VARCHAR(255) NULL,
  email VARCHAR(255) NULL,
  website VARCHAR(255) NULL,
  opening_hours VARCHAR(50) NULL,
  closing_hours VARCHAR(50) NULL,
  phone VARCHAR(255) NULL,
  fax VARCHAR(50) NULL,
  whatsapp VARCHAR(50) NULL,
  country VARCHAR(100) NULL,
  city VARCHAR(100) NULL,
  district VARCHAR(100) NULL,
  address TEXT NULL,
  postal_code VARCHAR(30) NULL,
  map_code TEXT NULL,
  lat DECIMAL(10,8) NULL,
  lng DECIMAL(11,8) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  branch_id INT UNSIGNED NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT NULL,
  contact_name VARCHAR(200) NULL,
  contact_email VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_departments_branch_id (branch_id),
  CONSTRAINT fk_departments_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id INT UNSIGNED NULL,
  branch_id INT UNSIGNED NULL,
  department_id INT UNSIGNED NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  username VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar VARCHAR(255) NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_id (role_id),
  KEY idx_users_branch_id (branch_id),
  KEY idx_users_department_id (department_id),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  key_name VARCHAR(100) NOT NULL,
  key_value TEXT NULL,
  group_name VARCHAR(100) NOT NULL DEFAULT 'general',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_site_settings_key_group (key_name, group_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS social_media (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  platform VARCHAR(100) NOT NULL,
  url VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bank_accounts (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  bank_name VARCHAR(200) NOT NULL,
  branch_name VARCHAR(200) NULL,
  account_holder VARCHAR(200) NOT NULL,
  account_number VARCHAR(100) NOT NULL,
  iban VARCHAR(100) NULL,
  swift VARCHAR(100) NULL,
  currency VARCHAR(20) NOT NULL DEFAULT 'TRY',
  description TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS form_settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  form_name VARCHAR(150) NOT NULL,
  form_code VARCHAR(100) NOT NULL,
  to_email VARCHAR(255) NOT NULL,
  cc VARCHAR(255) NULL,
  bcc VARCHAR(255) NULL,
  sender_name VARCHAR(150) NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_form_settings_form_code (form_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  parent_id INT UNSIGNED NULL,
  slug VARCHAR(255) NOT NULL,
  image VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  show_in_menu TINYINT(1) NOT NULL DEFAULT 0,
  show_in_footer TINYINT(1) NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_categories_parent_id (parent_id),
  UNIQUE KEY uq_categories_slug (slug),
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NULL,
  slug VARCHAR(255) NOT NULL,
  cover_image VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_pages_category_id (category_id),
  UNIQUE KEY uq_pages_slug (slug),
  CONSTRAINT fk_pages_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS content_translations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  rel_type ENUM('category','page') NOT NULL,
  rel_id INT UNSIGNED NOT NULL,
  lang_code VARCHAR(10) NOT NULL,
  title VARCHAR(255) NULL,
  short_title VARCHAR(150) NULL,
  summary TEXT NULL,
  content LONGTEXT NULL,
  seo_title VARCHAR(255) NULL,
  seo_description TEXT NULL,
  seo_keywords VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_content_translations_rel (rel_type, rel_id),
  KEY idx_content_translations_lang (lang_code),
  UNIQUE KEY uq_content_translation (rel_type, rel_id, lang_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_library (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100) NULL,
  file_size BIGINT UNSIGNED NULL,
  uploaded_by INT UNSIGNED NULL,
  alt_text VARCHAR(255) NULL,
  folder VARCHAR(150) NOT NULL DEFAULT 'general',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_uploaded_by (uploaded_by),
  CONSTRAINT fk_media_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sliders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type VARCHAR(20) NOT NULL DEFAULT 'slider',
  title VARCHAR(255) NOT NULL,
  subtitle VARCHAR(255) NULL,
  description TEXT NULL,
  web_image VARCHAR(255) NULL,
  mobile_image VARCHAR(255) NULL,
  link_url VARCHAR(255) NULL,
  link_title VARCHAR(100) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  start_date DATETIME NULL,
  end_date DATETIME NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gallery_photos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  image VARCHAR(255) NOT NULL,
  title VARCHAR(255) NULL,
  description TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status TINYINT(1) NOT NULL DEFAULT 1,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  form_type VARCHAR(100) NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  subject VARCHAR(255) NULL,
  message TEXT NOT NULL,
  ip_address VARCHAR(45) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  is_archived TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hr_applications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(200) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255) NOT NULL,
  position VARCHAR(150) NOT NULL,
  branch_id INT UNSIGNED NULL,
  department_id INT UNSIGNED NULL,
  message TEXT NULL,
  cv_file VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_hr_applications_branch (branch_id),
  KEY idx_hr_applications_department (department_id),
  CONSTRAINT fk_hr_branch FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_hr_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  full_name VARCHAR(200) NULL,
  status TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_newsletter_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  action VARCHAR(150) NOT NULL,
  module VARCHAR(150) NOT NULL,
  record_id INT UNSIGNED NULL,
  ip_address VARCHAR(45) NULL,
  details TEXT NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activity_logs_user (user_id),
  CONSTRAINT fk_activity_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO roles (id, name, is_system, description)
SELECT 1, 'Super Admin', 1, 'Full system administration access'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'Super Admin');

INSERT INTO languages (code, name, flag, is_default, status, sort_order)
SELECT 'tr', 'Türkçe', '🇹🇷', 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM languages WHERE code = 'tr');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'dashboard', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'dashboard');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'users', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'users');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'roles', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'roles');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'settings', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'settings');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'content', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'content');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'media', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'media');

INSERT INTO permissions (role_id, module, can_view, can_add, can_edit, can_delete, can_publish, can_sort, can_export)
SELECT 1, 'messages', 1, 1, 1, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE role_id = 1 AND module = 'messages');

INSERT INTO branches (id, name, image, email, phone, fax, whatsapp, country, city, district, address, postal_code, map_code, lat, lng, sort_order, status)
SELECT 1, 'Merkez Şube', NULL, 'info@corkadmin.com', '+905551234567', NULL, '+905551234567', 'Türkiye', 'İstanbul', 'Kadıköy', 'Merkez Mahallesi, Örnek Sokak No: 1', '34700', NULL, 41.0082, 28.9784, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM branches WHERE id = 1);

INSERT INTO departments (id, branch_id, name, description, sort_order, status)
SELECT 1, 1, 'Yönetim', 'Yönetim departmanı', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = 1);

INSERT INTO departments (id, branch_id, name, description, sort_order, status)
SELECT 2, 1, 'Muhasebe', 'Muhasebe departmanı', 2, 1
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = 2);

INSERT INTO departments (id, branch_id, name, description, sort_order, status)
SELECT 3, 1, 'İnsan Kaynakları', 'İnsan kaynakları departmanı', 3, 1
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = 3);

INSERT INTO users (role_id, branch_id, department_id, first_name, last_name, username, email, phone, password_hash, avatar, status)
SELECT 1, 1, 1, 'Admin', 'User', 'admin', 'admin@corkadmin.com', '+905551234567', '$2a$10$J9NfKQKx6xA9X7uV0w8w8u5R6R8mA7P5D2lOi9G7w7gI7QX9hL4K', NULL, 1
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin');

INSERT INTO site_settings (key_name, key_value, group_name)
SELECT 'site_title', 'CORK Admin Panel', 'general'
WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key_name = 'site_title' AND group_name = 'general');

INSERT INTO site_settings (key_name, key_value, group_name)
SELECT 'site_description', 'Modern yönetim paneli', 'general'
WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key_name = 'site_description' AND group_name = 'general');

INSERT INTO site_settings (key_name, key_value, group_name)
SELECT 'site_slogan', 'Güçlü, hızlı ve modern', 'general'
WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key_name = 'site_slogan' AND group_name = 'general');

INSERT INTO site_settings (key_name, key_value, group_name)
SELECT 'default_language', 'tr', 'general'
WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key_name = 'default_language' AND group_name = 'general');

INSERT INTO site_settings (key_name, key_value, group_name)
SELECT 'maintenance_mode', '0', 'general'
WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE key_name = 'maintenance_mode' AND group_name = 'general');

INSERT INTO social_media (platform, url, sort_order, status)
SELECT 'facebook', 'https://facebook.com', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM social_media WHERE platform = 'facebook');

INSERT INTO social_media (platform, url, sort_order, status)
SELECT 'instagram', 'https://instagram.com', 2, 1
WHERE NOT EXISTS (SELECT 1 FROM social_media WHERE platform = 'instagram');

INSERT INTO social_media (platform, url, sort_order, status)
SELECT 'linkedin', 'https://linkedin.com', 3, 1
WHERE NOT EXISTS (SELECT 1 FROM social_media WHERE platform = 'linkedin');

INSERT INTO bank_accounts (bank_name, branch_name, account_holder, account_number, iban, swift, currency, description, sort_order, status)
SELECT 'Türkiye İş Bankası', 'Merkez Şube', 'CORK Admin', '123456789', 'TR123456789012345678901234', 'ISBKTRIS', 'TRY', 'Ana hesap', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM bank_accounts WHERE account_number = '123456789');

INSERT INTO form_settings (form_name, form_code, to_email, cc, bcc, sender_name, status)
SELECT 'İletişim Formu', 'contact_form', 'info@corkadmin.com', NULL, NULL, 'CORK Admin', 1
WHERE NOT EXISTS (SELECT 1 FROM form_settings WHERE form_code = 'contact_form');

INSERT INTO categories (parent_id, slug, image, sort_order, show_in_menu, show_in_footer, status)
SELECT NULL, 'anasayfa', NULL, 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'anasayfa');

INSERT INTO pages (category_id, slug, cover_image, sort_order, status)
SELECT 1, 'hakkimizda', NULL, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM pages WHERE slug = 'hakkimizda');

INSERT INTO content_translations (rel_type, rel_id, lang_code, title, short_title, summary, content, seo_title, seo_description, seo_keywords)
SELECT 'page', 1, 'tr', 'Hakkımızda', 'Hakkımızda', 'Kurumsal tanıtım içeriği', '<p>Merhaba, bu sayfa örnek içeriğe sahiptir.</p>', 'Hakkımızda | CORK Admin', 'Kurumsal ve yönetim paneli hakkında kısa açıklama', 'hakkimizda, admin, panel'
WHERE NOT EXISTS (SELECT 1 FROM content_translations WHERE rel_type = 'page' AND rel_id = 1 AND lang_code = 'tr');

INSERT INTO sliders (type, title, subtitle, description, web_image, mobile_image, link_url, link_title, sort_order, start_date, end_date, status)
SELECT 'slider', 'Modern Yönetim Paneli', 'Güçlü ve basit çözümler', 'CORK Admin template yapısına uygun modern yönetim arayüzü.', NULL, NULL, '/', 'İncele', 1, NOW(), DATE_ADD(NOW(), INTERVAL 365 DAY), 1
WHERE NOT EXISTS (SELECT 1 FROM sliders WHERE title = 'Modern Yönetim Paneli');

INSERT INTO newsletter (email, full_name, status)
SELECT 'newsletter@corkadmin.com', 'Newsletter Üyesi', 1
WHERE NOT EXISTS (SELECT 1 FROM newsletter WHERE email = 'newsletter@corkadmin.com');

-- ============================================================================
-- İçerik modülleri (Modül Yönetimi'nden aktifleştirilebilen dinamik CRUD modülleri)
-- Ortak kolon seti: title, image, active, sort_order, translations (JSON), extra (JSON)
-- ============================================================================

CREATE TABLE IF NOT EXISTS emlak (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  translations JSON NULL,
  extra JSON NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  translations JSON NULL,
  extra JSON NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS partners (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  translations JSON NULL,
  extra JSON NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faqs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  translations JSON NULL,
  extra JSON NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blogs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  translations JSON NULL,
  extra JSON NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  image VARCHAR(500) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  translations JSON NULL,
  extra JSON NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
