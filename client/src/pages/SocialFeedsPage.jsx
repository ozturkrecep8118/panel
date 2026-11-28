import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AtSign, ThumbsUp, Share2 } from 'lucide-react';
import SimpleContentPage from './SimpleContentPage';

const TABS = [
    { key: 'instagramFeed', icon: AtSign, title: 'instagramTitle', desc: 'instagramDesc' },
    { key: 'facebookFeed', icon: ThumbsUp, title: 'facebookTitle', desc: 'facebookDesc' }
];

const SocialFeedsPage = () => {
    const { t } = useTranslation();
    const [tab, setTab] = useState('instagramFeed');

    return (
        <div className="page sf-page">
            <div className="sf-header">
                <div className="sf-header-icon"><Share2 size={22} /></div>
                <div>
                    <h2 className="page-title">{t('pages.socialFeedsTitle')}</h2>
                    <p className="cm-header-desc">{t('pages.socialFeedsDesc')}</p>
                </div>
            </div>

            <div className="sf-tabs">
                {TABS.map((tabItem) => {
                    const TabIcon = tabItem.icon;
                    return (
                        <button
                            key={tabItem.key}
                            type="button"
                            className={`sf-tab${tab === tabItem.key ? ' active' : ''}`}
                            onClick={() => setTab(tabItem.key)}
                        >
                            <TabIcon size={15} /> {t(`pages.${tabItem.title}`)}
                        </button>
                    );
                })}
            </div>

            <SimpleContentPage key={tab} module={tab} embedded />
        </div>
    );
};

export default SocialFeedsPage;