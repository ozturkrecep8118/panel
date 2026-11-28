const express = require('express');
const router = express.Router();

const { authMiddleware } = require('../middlewares/auth');
const { checkPermission } = require('../middlewares/permissionMiddleware');
const { getDashboardSummary } = require('../controllers/dashboardController');
const {
    getSettings,
    updateSettings,
    reorderSocialMedia,
    createSocialMedia,
    updateSocialMedia,
    deleteSocialMedia,
    createFormSetting,
    updateFormSetting,
    deleteFormSetting
} = require('../controllers/settingsController');
const { getBranches, createBranch, updateBranch, deleteBranch, reorderBranches, updateBranchStatus, getDeletedBranches, restoreBranch, purgeBranch, createDepartment, updateDepartment, deleteDepartment, updateDepartmentStatus, reorderDepartments, getDeletedDepartments, restoreDepartment, purgeDepartment } = require('../controllers/branchController');
const { getBankAccounts, createBankAccount, updateBankAccount, deleteBankAccount, reorderBankAccounts, updateBankAccountStatus, getDeletedBankAccounts, restoreBankAccount, purgeBankAccount } = require('../controllers/bankAccountController');
const { getPages, createPage, updatePage, deletePage, getDeletedPages, restorePage, purgePage, getUsersForAssignment, saveRevision, listRevisions, restoreRevision, copyPage, reorderPages, publishPage, unpublishPage, submitForApproval, approvePage, rejectPage, clearRejectReason, getStats, getPageDetails, saveBlocks, incrementView, autosave, revisionDiff, getApprovers, bulkAction, getCustomFields, saveCustomFields, getTemplates, createTemplate, updateTemplate, deleteTemplate, buildBlocksFromTemplate, getPageAnalytics, executeScheduledPublish } = require('../controllers/pageController');
const { getMediaLibrary, uploadMedia, deleteMedia } = require('../controllers/mediaController');
const { getSliders, createSlider, updateSlider, deleteSlider, updateSliderStatus, reorderSliders, getDeletedSliders, restoreSlider, purgeSlider } = require('../controllers/sliderController');
const { getGalleryPhotos, createGalleryPhotos, deleteGalleryPhoto, updateGalleryPhotoStatus, reorderGalleryPhotos, getDeletedGalleryPhotos, restoreGalleryPhoto, purgeGalleryPhoto, getGalleryPhoto, updateGalleryPhoto, rotateGalleryPhoto, transformGalleryPhoto } = require('../controllers/galleryController');
const { getContactMessages, getContactMessageById, markMessageRead, deleteMessage, getHrApplications, getNewsletterSubscribers } = require('../controllers/messagesController');
const { getRoles, createRole, updateRole, deleteRole, getUsers, createUser, updateUser, resetUserPassword, deleteUser, getPermissionMatrix } = require('../controllers/userController');
const { aiChat } = require('../controllers/chatController');
const { upload, optimizeImageMiddleware } = require('../middlewares/upload');
const { getActivityLogs } = require('../controllers/activityLogController');
const { requestActivityLogger } = require('../middlewares/logMiddleware');
const {
    getModuleList,
    getModuleTrash,
    createModuleItem,
    updateModuleItem,
    updateModuleStatus,
    reorderModuleItems,
    deleteModuleItem,
    restoreModuleItem,
    purgeModuleItem,
    exportModuleItems,
    bulkUpdateStatus,
    bulkDelete
} = require('../controllers/contentModuleController');
const { getSimpleContent, updateSimpleContent } = require('../controllers/simpleContentController');

router.use(authMiddleware);
router.use(requestActivityLogger());

router.get('/activity-logs', checkPermission('settings', 'can_view'), getActivityLogs);

router.get('/dashboard', checkPermission('dashboard', 'can_view'), getDashboardSummary);
router.post('/ai-chat', aiChat);
router.get('/settings', checkPermission('settings', 'can_view'), getSettings);
router.put('/settings', checkPermission('settings', 'can_edit'), updateSettings);
router.put('/settings/social/reorder', checkPermission('settings', 'can_edit'), reorderSocialMedia);
router.post('/settings/social', checkPermission('settings', 'can_add'), createSocialMedia);
router.post('/settings/social-media', checkPermission('settings', 'can_add'), createSocialMedia);
router.put('/settings/social/:id', checkPermission('settings', 'can_edit'), updateSocialMedia);
router.delete('/settings/social/:id', checkPermission('settings', 'can_delete'), deleteSocialMedia);
router.delete('/settings/social-media/:id', checkPermission('settings', 'can_delete'), deleteSocialMedia);
router.post('/settings/forms', checkPermission('settings', 'can_add'), createFormSetting);
router.put('/settings/forms/:id', checkPermission('settings', 'can_edit'), updateFormSetting);
router.delete('/settings/forms/:id', checkPermission('settings', 'can_delete'), deleteFormSetting);

router.get('/branches', checkPermission('settings', 'can_view'), getBranches);
router.get('/branches/trash', checkPermission('settings', 'can_view'), getDeletedBranches);
router.post('/branches', checkPermission('settings', 'can_add'), createBranch);
router.put('/branches/reorder', checkPermission('settings', 'can_edit'), reorderBranches);
router.put('/branches/:id/status', checkPermission('settings', 'can_edit'), updateBranchStatus);
router.put('/branches/:id', checkPermission('settings', 'can_edit'), updateBranch);
router.delete('/branches/:id/purge', checkPermission('settings', 'can_delete'), purgeBranch);
router.delete('/branches/:id', checkPermission('settings', 'can_delete'), deleteBranch);
router.post('/branches/:id/restore', checkPermission('settings', 'can_edit'), restoreBranch);
router.post('/branches/departments', checkPermission('settings', 'can_add'), createDepartment);
router.get('/branches/departments/trash', checkPermission('settings', 'can_view'), getDeletedDepartments);
router.put('/branches/departments/reorder', checkPermission('settings', 'can_edit'), reorderDepartments);
router.put('/branches/departments/:id/status', checkPermission('settings', 'can_edit'), updateDepartmentStatus);
router.put('/branches/departments/:id', checkPermission('settings', 'can_edit'), updateDepartment);
router.delete('/branches/departments/:id/purge', checkPermission('settings', 'can_delete'), purgeDepartment);
router.delete('/branches/departments/:id', checkPermission('settings', 'can_delete'), deleteDepartment);
router.post('/branches/departments/:id/restore', checkPermission('settings', 'can_edit'), restoreDepartment);

router.get('/bank-accounts', checkPermission('settings', 'can_view'), getBankAccounts);
router.get('/bank-accounts/trash', checkPermission('settings', 'can_view'), getDeletedBankAccounts);
router.post('/bank-accounts', checkPermission('settings', 'can_add'), createBankAccount);
router.put('/bank-accounts/reorder', checkPermission('settings', 'can_edit'), reorderBankAccounts);
router.put('/bank-accounts/:id/status', checkPermission('settings', 'can_edit'), updateBankAccountStatus);
router.put('/bank-accounts/:id', checkPermission('settings', 'can_edit'), updateBankAccount);
router.delete('/bank-accounts/:id/purge', checkPermission('settings', 'can_delete'), purgeBankAccount);
router.delete('/bank-accounts/:id', checkPermission('settings', 'can_delete'), deleteBankAccount);
router.post('/bank-accounts/:id/restore', checkPermission('settings', 'can_edit'), restoreBankAccount);

router.get('/pages', checkPermission('content', 'can_view'), getPages);
router.post('/pages', checkPermission('content', 'can_add'), createPage);
router.get('/pages/stats', checkPermission('content', 'can_view'), getStats);
router.get('/pages/users/assignment', checkPermission('content', 'can_view'), getUsersForAssignment);
router.get('/pages/users/approvers', checkPermission('content', 'can_view'), getApprovers);
router.get('/pages/templates', checkPermission('content', 'can_view'), getTemplates);
router.post('/pages/templates', checkPermission('content', 'can_add'), createTemplate);
router.put('/pages/templates/:id', checkPermission('content', 'can_edit'), updateTemplate);
router.delete('/pages/templates/:id', checkPermission('content', 'can_delete'), deleteTemplate);
router.get('/pages/templates/:id/blocks', checkPermission('content', 'can_view'), buildBlocksFromTemplate);
router.get('/pages/analytics', checkPermission('content', 'can_view'), getPageAnalytics);
router.post('/pages/scheduled/execute', checkPermission('content', 'can_publish'), executeScheduledPublish);
router.put('/pages/reorder', checkPermission('content', 'can_edit'), reorderPages);
    router.post('/pages/bulk', checkPermission('content', 'can_edit'), bulkAction);
    router.get('/pages/trash', checkPermission('content', 'can_view'), getDeletedPages);
    router.post('/pages/:id/restore', checkPermission('content', 'can_edit'), restorePage);
    router.delete('/pages/:id/purge', checkPermission('content', 'can_delete'), purgePage);
    router.put('/pages/:id', checkPermission('content', 'can_edit'), updatePage);
router.delete('/pages/:id', checkPermission('content', 'can_delete'), deletePage);
router.post('/pages/:id/copy', checkPermission('content', 'can_add'), copyPage);
router.post('/pages/:id/publish', checkPermission('content', 'can_publish'), publishPage);
router.post('/pages/:id/unpublish', checkPermission('content', 'can_publish'), unpublishPage);
router.post('/pages/:id/submit', checkPermission('content', 'can_edit'), submitForApproval);
router.post('/pages/:id/approve', checkPermission('content', 'can_publish'), approvePage);
router.post('/pages/:id/reject', checkPermission('content', 'can_publish'), rejectPage);
router.post('/pages/:id/clear-reject', checkPermission('content', 'can_edit'), clearRejectReason);
router.post('/pages/:id/blocks', checkPermission('content', 'can_edit'), saveBlocks);
router.get('/pages/:id/custom-fields', checkPermission('content', 'can_view'), getCustomFields);
router.post('/pages/:id/custom-fields', checkPermission('content', 'can_edit'), saveCustomFields);
router.post('/pages/:id/view', checkPermission('content', 'can_view'), incrementView);
router.post('/pages/:id/autosave', checkPermission('content', 'can_edit'), autosave);
router.post('/pages/:id/revisions', checkPermission('content', 'can_edit'), saveRevision);
router.get('/pages/:id/revisions', checkPermission('content', 'can_view'), listRevisions);
router.post('/pages/:id/revisions/:revisionId/restore', checkPermission('content', 'can_edit'), restoreRevision);
router.get('/pages/:id/revisions/:revisionId/diff/:otherRevisionId', checkPermission('content', 'can_view'), revisionDiff);
router.get('/pages/:id', checkPermission('content', 'can_view'), getPageDetails);

router.get('/media', checkPermission('media', 'can_view'), getMediaLibrary);
router.post('/media/upload', checkPermission('media', 'can_add'), upload.single('file'), optimizeImageMiddleware, uploadMedia);
router.delete('/media/:id', checkPermission('media', 'can_delete'), deleteMedia);

router.get('/sliders', checkPermission('media', 'can_view'), getSliders);
router.get('/sliders/trash', checkPermission('media', 'can_delete'), getDeletedSliders);
router.post('/sliders', checkPermission('media', 'can_add'), createSlider);
router.put('/sliders/reorder', checkPermission('media', 'can_edit'), reorderSliders);
router.put('/sliders/:id/status', checkPermission('media', 'can_edit'), updateSliderStatus);
router.put('/sliders/:id', checkPermission('media', 'can_edit'), updateSlider);
router.post('/sliders/:id/restore', checkPermission('media', 'can_delete'), restoreSlider);
router.delete('/sliders/:id/purge', checkPermission('media', 'can_delete'), purgeSlider);
router.delete('/sliders/:id', checkPermission('media', 'can_delete'), deleteSlider);

router.get('/gallery/photos', checkPermission('media', 'can_view'), getGalleryPhotos);
router.get('/gallery/photos/trash', checkPermission('media', 'can_delete'), getDeletedGalleryPhotos);
router.post('/gallery/photos', checkPermission('media', 'can_add'), upload.array('files', 20), createGalleryPhotos);
router.put('/gallery/photos/reorder', checkPermission('media', 'can_edit'), reorderGalleryPhotos);
router.get('/gallery/photos/:id', checkPermission('media', 'can_view'), getGalleryPhoto);
router.put('/gallery/photos/:id', checkPermission('media', 'can_edit'), updateGalleryPhoto);
router.put('/gallery/photos/:id/status', checkPermission('media', 'can_edit'), updateGalleryPhotoStatus);
router.post('/gallery/photos/:id/restore', checkPermission('media', 'can_delete'), restoreGalleryPhoto);
router.post('/gallery/photos/:id/rotate', checkPermission('media', 'can_edit'), rotateGalleryPhoto);
router.post('/gallery/photos/:id/transform', checkPermission('media', 'can_edit'), transformGalleryPhoto);
router.delete('/gallery/photos/:id/purge', checkPermission('media', 'can_delete'), purgeGalleryPhoto);
router.delete('/gallery/photos/:id', checkPermission('media', 'can_delete'), deleteGalleryPhoto);

router.get('/forms', checkPermission('messages', 'can_view'), getContactMessages);
router.get('/forms/:id', checkPermission('messages', 'can_view'), getContactMessageById);
router.patch('/forms/:id/read', checkPermission('messages', 'can_edit'), markMessageRead);
router.delete('/forms/:id', checkPermission('messages', 'can_delete'), deleteMessage);
router.get('/messages', checkPermission('messages', 'can_view'), getContactMessages);
router.get('/messages/hr-applications', checkPermission('messages', 'can_view'), getHrApplications);
router.get('/messages/newsletter', checkPermission('messages', 'can_view'), getNewsletterSubscribers);

router.get('/roles', checkPermission('roles', 'can_view'), getRoles);
router.post('/roles', checkPermission('roles', 'can_add'), createRole);
router.put('/roles/:id', checkPermission('roles', 'can_edit'), updateRole);
router.delete('/roles/:id', checkPermission('roles', 'can_delete'), deleteRole);
router.get('/roles/matrix', checkPermission('roles', 'can_view'), getPermissionMatrix);

router.get('/users', checkPermission('users', 'can_view'), getUsers);
router.post('/users', checkPermission('users', 'can_add'), createUser);
router.put('/users/:id', checkPermission('users', 'can_edit'), updateUser);
router.delete('/users/:id', checkPermission('users', 'can_delete'), deleteUser);
router.post('/users/:id/reset-password', checkPermission('users', 'can_edit'), resetUserPassword);

// --- İçerik modülleri (dinamik CRUD) ---
const CONTENT_MODULES = ['emlak', 'projects', 'partners', 'faqs', 'blogs', 'team'];
const withModule = (mod) => (req, res, next) => { req.params.module = mod; next(); };
CONTENT_MODULES.forEach((mod) => {
    router.get(`/content-modules/${mod}`, checkPermission(mod, 'can_view'), withModule(mod), getModuleList);
    router.get(`/content-modules/${mod}/trash`, checkPermission(mod, 'can_view'), withModule(mod), getModuleTrash);
    router.get(`/content-modules/${mod}/export`, checkPermission(mod, 'can_view'), withModule(mod), exportModuleItems);
    router.post(`/content-modules/${mod}`, checkPermission(mod, 'can_add'), withModule(mod), createModuleItem);
    router.post(`/content-modules/${mod}/bulk-status`, checkPermission(mod, 'can_edit'), withModule(mod), bulkUpdateStatus);
    router.post(`/content-modules/${mod}/bulk-delete`, checkPermission(mod, 'can_delete'), withModule(mod), bulkDelete);
    router.put(`/content-modules/${mod}/reorder`, checkPermission(mod, 'can_edit'), withModule(mod), reorderModuleItems);
    router.put(`/content-modules/${mod}/:id/status`, checkPermission(mod, 'can_edit'), withModule(mod), updateModuleStatus);
    router.put(`/content-modules/${mod}/:id`, checkPermission(mod, 'can_edit'), withModule(mod), updateModuleItem);
    router.post(`/content-modules/${mod}/:id/restore`, checkPermission(mod, 'can_edit'), withModule(mod), restoreModuleItem);
    router.delete(`/content-modules/${mod}/:id`, checkPermission(mod, 'can_delete'), withModule(mod), deleteModuleItem);
    router.delete(`/content-modules/${mod}/:id/purge`, checkPermission(mod, 'can_delete'), withModule(mod), purgeModuleItem);
});

// --- Basit içerik/ayar modülleri ---
const SIMPLE_CONTENT_MODULES = ['cookiePolicy', 'googleTranslate', 'instagramFeed', 'facebookFeed'];
SIMPLE_CONTENT_MODULES.forEach((mod) => {
    router.get(`/simple-content/${mod}`, checkPermission(mod, 'can_view'), withModule(mod), getSimpleContent);
    router.put(`/simple-content/${mod}`, checkPermission(mod, 'can_edit'), withModule(mod), updateSimpleContent);
});

module.exports = router;
