import { useState } from 'react';
import { ArrowRight, Check, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import PageHero from '../components/PageHero';
import { useSiteData } from '../context/SiteDataContext';
import { sendContactMessage } from '../api';
import useReveal from '../hooks/useReveal';

export default function ContactPage() {
  const { data } = useSiteData();
  const contact = data.landing?.contact || {};
  useReveal();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', subject: '', message: '' });
  const [formState, setFormState] = useState({ status: 'idle', message: '' });
  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault(); setFormState({ status: 'loading', message: '' });
    try { const r = await sendContactMessage({ ...form, form_type: 'contact_form' }); setFormState({ status: 'success', message: r?.message || 'Mesajınız alındı.' }); setForm({ full_name: '', email: '', phone: '', subject: '', message: '' }); }
    catch (err) { setFormState({ status: 'error', message: err.message }); }
  };
  return (
    <div className="page page-contact">
      <PageHero eyebrow="İletişim" icon={MessageCircle} title={contact.title || 'İletişime geçin'} subtitle={contact.subtitle} />
      <section className="section">
        <div className="container contact-layout">
          <div className="contact-left" data-reveal>
            <div className="contact-cards">
              {contact.email && <a href={`mailto:${contact.email}`} className="c-info"><span className="c-info-icon"><Mail size={18} /></span><span><small>E-posta</small><strong>{contact.email}</strong></span></a>}
              {contact.phone && <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="c-info"><span className="c-info-icon"><Phone size={18} /></span><span><small>Telefon</small><strong>{contact.phone}</strong></span></a>}
              {contact.address && <div className="c-info"><span className="c-info-icon"><MapPin size={18} /></span><span><small>Adres</small><strong>{contact.address}</strong></span></div>}
            </div>
            <div className="contact-perks"><span><Check size={15} /> 24 saat içinde dönüş</span><span><Clock size={15} /> Hafta içi 09:00–18:00</span></div>
          </div>
          <form className="contact-form fancy" onSubmit={handleSubmit} data-reveal style={{ '--delay': '80ms' }}>
            <h3>Mesaj gönderin</h3>
            <div className="form-row"><label><span>Ad soyad *</span><input required name="full_name" value={form.full_name} onChange={handleChange} /></label><label><span>E-posta</span><input type="email" name="email" value={form.email} onChange={handleChange} /></label></div>
            <div className="form-row"><label><span>Telefon</span><input name="phone" value={form.phone} onChange={handleChange} /></label><label><span>Konu</span><input name="subject" value={form.subject} onChange={handleChange} /></label></div>
            <label><span>Mesajınız *</span><textarea required rows={5} name="message" value={form.message} onChange={handleChange} /></label>
            <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={formState.status === 'loading'}>{formState.status === 'loading' ? 'Gönderiliyor...' : 'Mesajı Gönder'} <Send size={17} /></button>
            {formState.message && <p className={`form-message ${formState.status}`}>{formState.message}</p>}
          </form>
        </div>
      </section>
    </div>
  );
}
