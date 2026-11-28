import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import ProtectedRoute from './ProtectedRoute';
import MainLayout from '../components/MainLayout';
import { LanguageProvider } from '../context/LanguageContext';
import SettingsPage from '../pages/SettingsPage';
import InvoiceInfoPage from '../pages/InvoiceInfoPage';
import BranchesPage from '../pages/BranchesPage';
import BankAccountsPage from '../pages/BankAccountsPage';
import DepartmentsPage from '../pages/DepartmentsPage';
import PagesPage from '../pages/PagesPage';
import SlidersPage from '../pages/SlidersPage';
import GalleryPage from '../pages/GalleryPage';
import GalleryPhotoDetailPage from '../pages/GalleryPhotoDetailPage';
import FormsPage from '../pages/FormsPage';
import MessagesPage from '../pages/MessagesPage';
import HrApplicationsPage from '../pages/HrApplicationsPage';
import NewsletterPage from '../pages/NewsletterPage';
import RolesPage from '../pages/RolesPage';
import UsersPage from '../pages/UsersPage';
import LangModuleWizardPage from '../pages/LangModuleWizardPage';
import ActivityLogsPage from '../pages/ActivityLogsPage';
import SystemSettingsPage from '../pages/SystemSettingsPage';
import MailSignaturePage from '../pages/MailSignaturePage';
import ContentModulePage from '../components/ContentModulePage';
import SimpleContentPage from '../pages/SimpleContentPage';
import SocialFeedsPage from '../pages/SocialFeedsPage';

const AppRoutes = () => (
    <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
            path="/admin"
            element={
                <ProtectedRoute>
                    <LanguageProvider>
                        <MainLayout />
                    </LanguageProvider>
                </ProtectedRoute>
            }
        >
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="kurum/fatura" element={<InvoiceInfoPage />} />
            <Route path="kurum/subeler" element={<BranchesPage />} />
            <Route path="kurum/banka-hesaplari" element={<BankAccountsPage />} />
            <Route path="kurum/departmanlar" element={<DepartmentsPage />} />
            <Route path="branches" element={<Navigate to="/admin/kurum/subeler" replace />} />
            <Route path="pages" element={<PagesPage />} />
            <Route path="sliders" element={<SlidersPage />} />
            <Route path="gallery" element={<GalleryPage />} />
            <Route path="gallery/:id" element={<GalleryPhotoDetailPage />} />
            <Route path="forms" element={<FormsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="messages/hr" element={<HrApplicationsPage />} />
            <Route path="messages/newsletter" element={<NewsletterPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="dil-modul-sihirbazi" element={<LangModuleWizardPage />} />
            <Route path="islem-kayitlari" element={<ActivityLogsPage />} />
            <Route path="sistem-ayarlari" element={<SystemSettingsPage />} />
            <Route path="mail-imza" element={<MailSignaturePage />} />
            <Route path="moduller/emlak" element={<ContentModulePage module="emlak" />} />
            <Route path="moduller/projeler" element={<ContentModulePage module="projects" />} />
            <Route path="moduller/cozum-ortaklari" element={<ContentModulePage module="partners" />} />
            <Route path="moduller/sss" element={<ContentModulePage module="faqs" />} />
            <Route path="moduller/blog" element={<ContentModulePage module="blogs" />} />
            <Route path="moduller/ekip" element={<ContentModulePage module="team" />} />
            <Route path="moduller/cerez-aydinlatma" element={<SimpleContentPage module="cookiePolicy" />} />
            <Route path="moduller/google-ceviri" element={<SimpleContentPage module="googleTranslate" />} />
            <Route path="moduller/sosyal-medya-feed" element={<SocialFeedsPage />} />
            <Route path="moduller/instagram-feed" element={<Navigate to="/admin/moduller/sosyal-medya-feed" replace />} />
            <Route path="moduller/facebook-feed" element={<Navigate to="/admin/moduller/sosyal-medya-feed" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
);

export default AppRoutes;
