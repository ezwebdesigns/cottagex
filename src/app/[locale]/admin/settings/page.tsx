// AdminSettingsPage — dynamic CMS content with complex nested structures
// Types are loosely enforced for flexibility with CMS data

'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Save, Loader2, Settings as SettingsIcon, Home, Image, Megaphone, Globe, Menu, Code, Plus, Trash2,
} from 'lucide-react';
import ImageUploader from '@/components/admin/ImageUploader';
import {
  ADMIN_BTN_ICON_DANGER,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT_CLASS,
  ADMIN_LABEL_CLASS,
  ADMIN_SELECT_CLASS,
  ADMIN_SUBCARD_CLASS,
  ADMIN_TEXTAREA_CLASS,
  AdminAccordion,
  AdminBadge,
  AdminCard,
  AdminLoadingState,
  AdminPageHeader,
} from '@/components/admin/AdminUI';

type HomepageHero = { tag: string; title: string; description: string; image: string; imageAlt: string };
type DestItem = { name: string; properties: string; image: string; imageAlt?: string; link?: string };
type HomepageDestinations = { title: string; description: string; items: DestItem[] };
type HomepageSearch = { title: string; description: string; columns?: { title: string; links: { text: string; url: string }[] }[] };
type ExploreItem = { icon: string; title: string; description: string };
type HomepageExplore = { title: string; description: string; subtitle: string; image: string; imageAlt: string; items: ExploreItem[] };
type HomepageInspiration = { title: string; description: string };
type HomepageFeaturedChalets = { title: string; subtitle: string };
type HomepageCTA = { title: string; description: string; buttonText: string; buttonLink: string; image: string; imageAlt: string };
type HomepageCTABar = { title: string; description: string; buttonText: string; buttonLink: string };
type HomepageIntro = {
  title: string;
  subtitle: string;
  content: string;
  ctaText: string;
  ctaLink: string;
  trustTitle: string;
  trustSubtitle: string;
  image: string;
  imageAlt: string;
};
type CategoryItem = { id: string; labelEn: string; labelFr: string; icon: string; link: string };
type CategoryBarConfig = { items: CategoryItem[] };

const tabs = [
  { id: 'general', label: 'General', icon: SettingsIcon },
  { id: 'homepage', label: 'Homepage', icon: Home },
  { id: 'seo', label: 'SEO', icon: Globe },
  { id: 'header', label: 'Header', icon: Image },
  { id: 'footer', label: 'Footer', icon: Megaphone },
  { id: 'side_menu', label: 'Side Menu', icon: Menu },
  { id: 'ads', label: 'Ads', icon: Code },
];

export default function AdminSettingsPage() {
  const { locale } = useParams<{ locale: string }>();
  const [activeTab, setActiveTab] = useState('general');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [general, setGeneral] = useState<any>(null);
  const [seo, setSeo] = useState<any>(null);
  const [header, setHeader] = useState<any>(null);
  const [footer, setFooter] = useState<any>(null);
  const [hero, setHero] = useState<HomepageHero | null>(null);
  const [destinations, setDestinations] = useState<HomepageDestinations | null>(null);
  const [search, setSearch] = useState<HomepageSearch | null>(null);
  const [explore, setExplore] = useState<HomepageExplore | null>(null);
  const [inspiration, setInspiration] = useState<HomepageInspiration | null>(null);
  const [featured, setFeatured] = useState<HomepageFeaturedChalets | null>(null);
  const [cta, setCta] = useState<HomepageCTA | null>(null);
  const [ctaBar, setCtaBar] = useState<HomepageCTABar | null>(null);
  const [intro, setIntro] = useState<HomepageIntro | null>(null);
  const [vrboCtaBar, setVrboCtaBar] = useState<HomepageCTABar | null>(null);
  const [categories, setCategories] = useState<CategoryBarConfig | null>(null);
  const [sideMenu, setSideMenu] = useState<any>(null);
  const [ads, setAds] = useState<any>(null);

  const [openHomeSection, setOpenHomeSection] = useState<string>('hero');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/admin/settings?all=1&locale=${locale}`);
        if (!res.ok) return;
        const d = (await res.json()).data || {};
        if (!alive) return;
        setGeneral(d.general ?? null);
        setSeo(d.seo ?? null);
        setHeader(d.header ?? null);
        setFooter(d.footer ?? null);
        setHero(d.homepage_hero ?? null);
        setDestinations(d.homepage_destinations ?? null);
        setSearch(d.homepage_search ?? null);
        setExplore(d.homepage_explore ?? null);
        setInspiration(d.homepage_inspiration ?? null);
        setFeatured(d.homepage_featured ?? null);
        setCta(d.homepage_cta ?? null);
        setCtaBar(d.homepage_cta_bar ?? null);
        const rawIntro = d.homepage_intro;
        setIntro({
          title: rawIntro?.title ?? (locale === 'fr' ? 'Explorez le Canada, un chalet à la fois' : 'Explore Canada, One Cottage at a Time'),
          subtitle: rawIntro?.subtitle ?? (locale === 'fr' ? 'Découvrez les plus belles destinations du Canada et trouvez le chalet idéal pour votre prochaine escapade.' : 'Discover Canada’s most beautiful destinations and find the perfect cottage for your next getaway.'),
          content: rawIntro?.content ?? (Array.isArray(rawIntro?.paragraphs) ? rawIntro.paragraphs.join('\n\n') : ''),
          ctaText: rawIntro?.ctaText ?? (locale === 'fr' ? 'Trouver votre prochain chalet' : 'Find your next getaway cottage'),
          ctaLink: rawIntro?.ctaLink ?? `/${locale}/search`,
          trustTitle: rawIntro?.trustTitle ?? (locale === 'fr' ? '240+ chalets vérifiés' : '240+ Verified Cottages'),
          trustSubtitle: rawIntro?.trustSubtitle ?? (locale === 'fr' ? 'Dans 9 provinces canadiennes' : 'Across 9 Canadian provinces'),
          image: rawIntro?.image ?? '/images/canada-map-intro.jpg',
          imageAlt: rawIntro?.imageAlt ?? (locale === 'fr' ? 'Carte des régions de chalets au Canada' : 'Map of Canada cottage regions'),
        });
        setVrboCtaBar(
          d.homepage_cta_bar_vrbo ??
          d.homepage_cta_bar ?? {
            title: 'Save on longer stays: Book 7+ nights & get an average 10% off!',
            description: 'Find deals on thousands of vacation rentals in Canada.',
            buttonText: 'Explore Cottages',
            buttonLink: 'https://www.vrbo.com/partnernetwork/p/lv/3PlVO89/',
          }
        );
        setCategories(d.homepage_categories ?? null);
        setSideMenu(d.side_menu ?? null);
        setAds(d.ads ?? null);
      } catch {}
    })();
    return () => { alive = false; };
  }, [locale]);

  const saveSection = async (section: string, data: any) => {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ section, data, locale }),
      });
      if (res.ok) {
        setSaved(true);
        // Invalidate settings cache after successful save
        await fetch('/api/admin/cache/invalidate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'settings' }),
        }).catch(() => {});
      } else {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        setError(err.error || 'Save failed');
      }
    } catch {
      setError('Network error — check console');
    } finally {
      setSaving(false);
    }
  };

  if (!general) return <AdminLoadingState label="Loading settings..." />;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Settings"
        description="Manage your site configuration"
        actions={
          <>
            {saved && <AdminBadge tone="green">Saved</AdminBadge>}
            {error && <AdminBadge tone="red">{error}</AdminBadge>}
          </>
        }
      >
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap rounded-full transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#003cba] text-white shadow-sm'
                  : 'bg-[#f7f9ff] text-slate-500 hover:bg-[#eef4ff] hover:text-[#191e3b]'
              }`}
            >
              <tab.icon size={14} />
              {tab.label}
            </button>
          ))}
        </div>
      </AdminPageHeader>

      {activeTab === 'general' && (
        <AdminCard title="General" subtitle="Core brand identity, logo and favicon">
          <div className="space-y-4">
            <Field label="Site Name" value={general.siteName} onChange={(v) => setGeneral({ ...general, siteName: v })} />
            <Field label="Site Description" value={general.siteDescription} onChange={(v) => setGeneral({ ...general, siteDescription: v })} textarea />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ImageUploader label="Logo" value={general.logo} onChange={(v) => setGeneral({ ...general, logo: v })} />
              <ImageUploader label="Favicon" value={general.favicon} onChange={(v) => setGeneral({ ...general, favicon: v })} />
            </div>
          </div>
          <SaveButton onClick={() => saveSection('general', general)} saving={saving} />
        </AdminCard>
      )}

      {activeTab === 'homepage' && (
        <div className="space-y-4">
          {hero && (
            <AdminAccordion title="1 — Hero Section" id="hero" isOpen={openHomeSection === 'hero'} onToggle={() => setOpenHomeSection(openHomeSection === 'hero' ? '' : 'hero')}>
              <Field label="Tag" value={hero.tag} onChange={(v) => setHero({ ...hero, tag: v })} />
              <Field label="Title" value={hero.title} onChange={(v) => setHero({ ...hero, title: v })} />
              <Field label="Description" value={hero.description} onChange={(v) => setHero({ ...hero, description: v })} textarea />
              <ImageUploader label="Background Image" value={hero.image} onChange={(v) => setHero({ ...hero, image: v })} />
              <Field label="Image Alt Text (SEO)" value={hero.imageAlt} onChange={(v) => setHero({ ...hero, imageAlt: v })} maxLength={255} />
              <SaveButton onClick={() => saveSection('homepage_hero', hero)} saving={saving} />
            </AdminAccordion>
          )}

          {categories && (
            <AdminAccordion title="2 — Category Icons" id="categories" isOpen={openHomeSection === 'categories'} onToggle={() => setOpenHomeSection(openHomeSection === 'categories' ? '' : 'categories')}>
              <div className="space-y-3">
                {categories.items.map((item, i) => (
                  <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Category {i + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = categories.items.filter((_, idx) => idx !== i);
                          setCategories({ ...categories, items: newItems });
                        }}
                        className={ADMIN_BTN_ICON_DANGER}
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        placeholder="ID (ex: lakefront)"
                        value={item.id}
                        onChange={(e) => {
                          const arr = [...categories.items]; arr[i] = { ...arr[i], id: e.target.value };
                          setCategories({ ...categories, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <select
                        value={item.icon}
                        onChange={(e) => {
                          const arr = [...categories.items]; arr[i] = { ...arr[i], icon: e.target.value };
                          setCategories({ ...categories, items: arr });
                        }}
                        className={ADMIN_SELECT_CLASS}
                      >
                        {['Kayak', 'Bath', 'Users', 'Gem', 'PawPrint', 'Mountain', 'Heart', 'Home', 'Trees', 'TreePine', 'Umbrella', 'Building2', 'Snowflake', 'Waves', 'Footprints', 'Compass', 'MapPin', 'Sunrise', 'Sailboat'].map(icon => (
                          <option key={icon} value={icon}>{icon}</option>
                        ))}
                      </select>
                      <input
                        placeholder="Label (English)"
                        value={item.labelEn}
                        onChange={(e) => {
                          const arr = [...categories.items]; arr[i] = { ...arr[i], labelEn: e.target.value };
                          setCategories({ ...categories, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <input
                        placeholder="Label (French)"
                        value={item.labelFr}
                        onChange={(e) => {
                          const arr = [...categories.items]; arr[i] = { ...arr[i], labelFr: e.target.value };
                          setCategories({ ...categories, items: arr });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                    </div>
                    <input
                      placeholder="Link (ex: /en/cottage-country/ontario)"
                      value={item.link}
                      onChange={(e) => {
                        const arr = [...categories.items]; arr[i] = { ...arr[i], link: e.target.value };
                        setCategories({ ...categories, items: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCategories({ ...categories, items: [...categories.items, { id: '', labelEn: '', labelFr: '', icon: 'Compass', link: '' }] })}
                  className={ADMIN_BTN_SECONDARY}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>
              <SaveButton onClick={() => saveSection('homepage_categories', categories)} saving={saving} />
            </AdminAccordion>
          )}

          {ctaBar && (
            <AdminAccordion
              title="3 — CTA Bar (Centered — No Button)"
              id="cta-bar"
              subtitle="Centered announcement banner below the Hero section (no button displayed on the public homepage)."
              isOpen={openHomeSection === 'cta-bar'}
              onToggle={() => setOpenHomeSection(openHomeSection === 'cta-bar' ? '' : 'cta-bar')}
            >
              <Field label="Title" value={ctaBar.title} onChange={(v) => setCtaBar({ ...ctaBar, title: v })} />
              <Field label="Description" value={ctaBar.description} onChange={(v) => setCtaBar({ ...ctaBar, description: v })} textarea />
              <SaveButton onClick={() => saveSection('homepage_cta_bar', ctaBar)} saving={saving} />
            </AdminAccordion>
          )}

          {intro && (
            <AdminAccordion
              title="4 — Intro Section"
              id="intro"
              subtitle="Editorial 2-column introduction with separate paragraphs (leave a blank line between paragraphs)."
              isOpen={openHomeSection === 'intro'}
              onToggle={() => setOpenHomeSection(openHomeSection === 'intro' ? '' : 'intro')}
            >
              <Field label="Title" value={intro.title} onChange={(v) => setIntro({ ...intro, title: v })} />
              <Field label="Subtitle" value={intro.subtitle} onChange={(v) => setIntro({ ...intro, subtitle: v })} />
              <Field label="Content (paragraphs separated by a blank line)" value={intro.content} onChange={(v) => setIntro({ ...intro, content: v })} textarea />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="CTA Button Text" value={intro.ctaText} onChange={(v) => setIntro({ ...intro, ctaText: v })} />
                <Field label="CTA Button Link" value={intro.ctaLink} onChange={(v) => setIntro({ ...intro, ctaLink: v })} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Trust Badge Title" value={intro.trustTitle} onChange={(v) => setIntro({ ...intro, trustTitle: v })} />
                <Field label="Trust Badge Subtitle" value={intro.trustSubtitle} onChange={(v) => setIntro({ ...intro, trustSubtitle: v })} />
              </div>
              <ImageUploader label="Image" value={intro.image} onChange={(v) => setIntro({ ...intro, image: v })} />
              <Field label="Image Alt Text (SEO)" value={intro.imageAlt} onChange={(v) => setIntro({ ...intro, imageAlt: v })} maxLength={255} />
              <SaveButton onClick={() => saveSection('homepage_intro', intro)} saving={saving} />
            </AdminAccordion>
          )}

          {destinations && (
            <AdminAccordion title="5 — Destinations Section" id="destinations" isOpen={openHomeSection === 'destinations'} onToggle={() => setOpenHomeSection(openHomeSection === 'destinations' ? '' : 'destinations')}>
              <Field label="Title" value={destinations.title} onChange={(v) => setDestinations({ ...destinations, title: v })} />
              <Field label="Description" value={destinations.description} onChange={(v) => setDestinations({ ...destinations, description: v })} textarea />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Destination Items</h4>
                <div className="space-y-3">
                  {destinations.items.map((item, i) => (
                    <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-3`}>
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Item {i + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const newItems = destinations.items.filter((_, idx) => idx !== i);
                            setDestinations({ ...destinations, items: newItems });
                          }}
                          className={ADMIN_BTN_ICON_DANGER}
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          placeholder="Name"
                          value={item.name}
                          onChange={(e) => {
                            const newItems = [...destinations.items];
                            newItems[i] = { ...newItems[i], name: e.target.value };
                            setDestinations({ ...destinations, items: newItems });
                          }}
                          className={ADMIN_INPUT_CLASS}
                        />
                        <input
                          placeholder="Properties (e.g. 320+ cottages)"
                          value={item.properties}
                          onChange={(e) => {
                            const newItems = [...destinations.items];
                            newItems[i] = { ...newItems[i], properties: e.target.value };
                            setDestinations({ ...destinations, items: newItems });
                          }}
                          className={ADMIN_INPUT_CLASS}
                        />
                      </div>
                      <input
                        placeholder="Link (e.g. /en/cottage-country/ontario)"
                        value={item.link || ''}
                        onChange={(e) => {
                          const newItems = [...destinations.items];
                          newItems[i] = { ...newItems[i], link: e.target.value };
                          setDestinations({ ...destinations, items: newItems });
                        }}
                        className={ADMIN_INPUT_CLASS}
                      />
                      <ImageUploader
                        label="Image"
                        value={item.image}
                        onChange={(v) => {
                          const newItems = [...destinations.items];
                          newItems[i] = { ...newItems[i], image: v };
                          setDestinations({ ...destinations, items: newItems });
                        }}
                      />
                      <Field
                        label="Image Alt Text (SEO)"
                        value={item.imageAlt || ''}
                        onChange={(v) => {
                          const newItems = [...destinations.items];
                          newItems[i] = { ...newItems[i], imageAlt: v };
                          setDestinations({ ...destinations, items: newItems });
                        }}
                        maxLength={255}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDestinations({ ...destinations, items: [...destinations.items, { name: '', properties: '', image: '', link: '' }] })}
                    className={ADMIN_BTN_SECONDARY}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Item
                  </button>
                </div>
              </div>
              <SaveButton onClick={() => saveSection('homepage_destinations', destinations)} saving={saving} />
            </AdminAccordion>
          )}

          {vrboCtaBar && (
            <AdminAccordion
              title="6 — VRBO CTA Bar"
              id="vrbo-cta-bar"
              subtitle="Promotional banner displayed between Destinations and Featured Chalets."
              isOpen={openHomeSection === 'vrbo-cta-bar'}
              onToggle={() => setOpenHomeSection(openHomeSection === 'vrbo-cta-bar' ? '' : 'vrbo-cta-bar')}
            >
              <Field label="Title" value={vrboCtaBar.title} onChange={(v) => setVrboCtaBar({ ...vrboCtaBar, title: v })} />
              <Field label="Description" value={vrboCtaBar.description} onChange={(v) => setVrboCtaBar({ ...vrboCtaBar, description: v })} textarea />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Button Text" value={vrboCtaBar.buttonText} onChange={(v) => setVrboCtaBar({ ...vrboCtaBar, buttonText: v })} />
                <Field label="Button Link" value={vrboCtaBar.buttonLink} onChange={(v) => setVrboCtaBar({ ...vrboCtaBar, buttonLink: v })} />
              </div>
              <SaveButton onClick={() => saveSection('homepage_cta_bar_vrbo', vrboCtaBar)} saving={saving} />
            </AdminAccordion>
          )}

          {featured && (
            <AdminAccordion
              title="7 — Featured Chalets"
              id="featured"
              subtitle="Chalets data comes from the database — only the title and subtitle are editable here."
              isOpen={openHomeSection === 'featured'}
              onToggle={() => setOpenHomeSection(openHomeSection === 'featured' ? '' : 'featured')}
            >
              <Field label="Title" value={featured.title} onChange={(v) => setFeatured({ ...featured, title: v })} />
              <Field label="Subtitle" value={featured.subtitle} onChange={(v) => setFeatured({ ...featured, subtitle: v })} textarea />
              <SaveButton onClick={() => saveSection('homepage_featured', featured)} saving={saving} />
            </AdminAccordion>
          )}

          {explore && (
            <AdminAccordion title="8 — Explore Section" id="explore" isOpen={openHomeSection === 'explore'} onToggle={() => setOpenHomeSection(openHomeSection === 'explore' ? '' : 'explore')}>
              <Field label="Title" value={explore.title} onChange={(v) => setExplore({ ...explore, title: v })} />
              <Field label="Description" value={explore.description} onChange={(v) => setExplore({ ...explore, description: v })} textarea />
              <Field label="Subtitle" value={explore.subtitle} onChange={(v) => setExplore({ ...explore, subtitle: v })} textarea />
              <ImageUploader label="Image" value={explore.image} onChange={(v) => setExplore({ ...explore, image: v })} />
              <Field label="Image Alt Text (SEO)" value={explore.imageAlt} onChange={(v) => setExplore({ ...explore, imageAlt: v })} maxLength={255} />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Items</h4>
                <div className="space-y-3">
                  {explore.items.map((item, i) => (
                    <div key={i} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                      <div className="flex gap-2 items-center">
                        <select
                          value={item.icon}
                          onChange={(e) => {
                            const arr = [...explore.items]; arr[i] = { ...arr[i], icon: e.target.value };
                            setExplore({ ...explore, items: arr });
                          }}
                          className={`${ADMIN_SELECT_CLASS} !w-auto`}
                        >
                          {['Waves', 'Trees', 'Compass', 'MapPin', 'Mountain', 'TreePine', 'Sunrise'].map(icon => (
                            <option key={icon} value={icon}>{icon}</option>
                          ))}
                        </select>
                        <input
                          placeholder="Title"
                          value={item.title}
                          onChange={(e) => {
                            const arr = [...explore.items]; arr[i] = { ...arr[i], title: e.target.value };
                            setExplore({ ...explore, items: arr });
                          }}
                          className={ADMIN_INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => setExplore({ ...explore, items: explore.items.filter((_, idx) => idx !== i) })}
                          className={ADMIN_BTN_ICON_DANGER}
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => {
                          const arr = [...explore.items]; arr[i] = { ...arr[i], description: e.target.value };
                          setExplore({ ...explore, items: arr });
                        }}
                        rows={2}
                        className={ADMIN_TEXTAREA_CLASS}
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExplore({ ...explore, items: [...explore.items, { icon: 'Compass', title: '', description: '' }] })}
                    className={ADMIN_BTN_SECONDARY}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Item
                  </button>
                </div>
              </div>
              <SaveButton onClick={() => saveSection('homepage_explore', explore)} saving={saving} />
            </AdminAccordion>
          )}

          {inspiration && (
            <AdminAccordion title="9 — Inspiration Section" id="inspiration" isOpen={openHomeSection === 'inspiration'} onToggle={() => setOpenHomeSection(openHomeSection === 'inspiration' ? '' : 'inspiration')}>
              <Field label="Title" value={inspiration.title} onChange={(v) => setInspiration({ ...inspiration, title: v })} />
              <Field label="Description" value={inspiration.description} onChange={(v) => setInspiration({ ...inspiration, description: v })} textarea />
              <SaveButton onClick={() => saveSection('homepage_inspiration', inspiration)} saving={saving} />
            </AdminAccordion>
          )}

          {search && (
            <AdminAccordion title="10 — Search Section" id="search" isOpen={openHomeSection === 'search'} onToggle={() => setOpenHomeSection(openHomeSection === 'search' ? '' : 'search')}>
              <Field label="Title" value={search.title} onChange={(v) => setSearch({ ...search, title: v })} />
              <Field label="Description" value={search.description} onChange={(v) => setSearch({ ...search, description: v })} textarea />
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Columns (4 columns)</h4>
                <div className="space-y-3">
                  {(search.columns ?? []).map((col, ci) => (
                    <div key={ci} className={`${ADMIN_SUBCARD_CLASS} space-y-3`}>
                      <div className="flex items-center gap-2">
                        <input
                          placeholder="Column Title"
                          value={col.title}
                          onChange={(e) => {
                            const arr = [...(search.columns || [])]; arr[ci] = { ...arr[ci], title: e.target.value };
                            setSearch({ ...search, columns: arr });
                          }}
                          className={ADMIN_INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => setSearch({ ...search, columns: (search.columns || []).filter((_, idx) => idx !== ci) })}
                          className={ADMIN_BTN_ICON_DANGER}
                          title="Remove Column"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Links</p>
                        {(col.links ?? []).map((link, li) => (
                          <div key={li} className="flex gap-2 items-center">
                            <input
                              placeholder="Text"
                              value={link.text}
                              onChange={(e) => {
                                const arr = [...(search.columns || [])];
                                const links = [...(arr[ci].links || [])]; links[li] = { ...links[li], text: e.target.value };
                                arr[ci] = { ...arr[ci], links };
                                setSearch({ ...search, columns: arr });
                              }}
                              className={ADMIN_INPUT_CLASS}
                            />
                            <input
                              placeholder="URL"
                              value={link.url}
                              onChange={(e) => {
                                const arr = [...(search.columns || [])];
                                const links = [...(arr[ci].links || [])]; links[li] = { ...links[li], url: e.target.value };
                                arr[ci] = { ...arr[ci], links };
                                setSearch({ ...search, columns: arr });
                              }}
                              className={`${ADMIN_INPUT_CLASS} font-mono`}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const arr = [...(search.columns || [])];
                                const links = (arr[ci].links || []).filter((_, idx) => idx !== li);
                                arr[ci] = { ...arr[ci], links };
                                setSearch({ ...search, columns: arr });
                              }}
                              className={ADMIN_BTN_ICON_DANGER}
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            const arr = [...(search.columns || [])];
                            const links = [...(arr[ci].links || []), { text: '', url: '' }];
                            arr[ci] = { ...arr[ci], links };
                            setSearch({ ...search, columns: arr });
                          }}
                          className={ADMIN_BTN_SECONDARY}
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Link
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSearch({ ...search, columns: [...(search.columns || []), { title: '', links: [] }] })}
                    className={ADMIN_BTN_SECONDARY}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Column
                  </button>
                </div>
              </div>
              <SaveButton onClick={() => saveSection('homepage_search', search)} saving={saving} />
            </AdminAccordion>
          )}

          {cta && (
            <AdminAccordion title="11 — CTA Section" id="cta" isOpen={openHomeSection === 'cta'} onToggle={() => setOpenHomeSection(openHomeSection === 'cta' ? '' : 'cta')}>
              <Field label="Title" value={cta.title} onChange={(v) => setCta({ ...cta, title: v })} />
              <Field label="Description" value={cta.description} onChange={(v) => setCta({ ...cta, description: v })} textarea />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Button Text" value={cta.buttonText} onChange={(v) => setCta({ ...cta, buttonText: v })} />
                <Field label="Button Link" value={cta.buttonLink} onChange={(v) => setCta({ ...cta, buttonLink: v })} />
              </div>
              <ImageUploader label="Image" value={cta.image} onChange={(v) => setCta({ ...cta, image: v })} />
              <Field label="Image Alt Text (SEO)" value={cta.imageAlt} onChange={(v) => setCta({ ...cta, imageAlt: v })} maxLength={255} />
              <SaveButton onClick={() => saveSection('homepage_cta', cta)} saving={saving} />
            </AdminAccordion>
          )}
        </div>
      )}

      {activeTab === 'seo' && (
        <AdminCard title="SEO" subtitle="Default metadata and analytics identifiers">
          <div className="space-y-4">
            <Field label="Default Title" value={seo?.defaultTitle ?? ''} onChange={(v) => setSeo({ ...seo, defaultTitle: v })} />
            <Field label="Default Description" value={seo?.defaultDescription ?? ''} onChange={(v) => setSeo({ ...seo, defaultDescription: v })} textarea />
            <ImageUploader label="OG Image" value={seo?.ogImage ?? ''} onChange={(v) => setSeo({ ...seo, ogImage: v })} />
            <Field label="Google Analytics ID" value={seo?.googleAnalyticsId ?? ''} onChange={(v) => setSeo({ ...seo, googleAnalyticsId: v })} />
          </div>
          <SaveButton onClick={() => saveSection('seo', seo)} saving={saving} />
        </AdminCard>
      )}

      {activeTab === 'header' && (
        <AdminCard title="Header" subtitle="Top navigation brand text and links">
          <div className="space-y-4">
            <Field label="Logo Text" value={header?.logoText ?? ''} onChange={(v) => setHeader({ ...header, logoText: v })} />
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Menu Items</h4>
              <div className="space-y-2.5">
                {(header?.menuItems ?? []).map((item: any, i: number) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      placeholder="Label"
                      value={item.label}
                      onChange={(e) => {
                        const newItems = [...header.menuItems];
                        newItems[i] = { ...newItems[i], label: e.target.value };
                        setHeader({ ...header, menuItems: newItems });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                    <input
                      placeholder="href (use {locale})"
                      value={item.href}
                      onChange={(e) => {
                        const newItems = [...header.menuItems];
                        newItems[i] = { ...newItems[i], href: e.target.value };
                        setHeader({ ...header, menuItems: newItems });
                      }}
                      className={`${ADMIN_INPUT_CLASS} font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setHeader({ ...header, menuItems: header.menuItems.filter((_: any, idx: number) => idx !== i) })}
                      className={ADMIN_BTN_ICON_DANGER}
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setHeader({ ...header, menuItems: [...header.menuItems, { label: '', href: '' }] })}
                  className={ADMIN_BTN_SECONDARY}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Menu Item
                </button>
              </div>
            </div>
          </div>
          <SaveButton onClick={() => saveSection('header', header)} saving={saving} />
        </AdminCard>
      )}

      {activeTab === 'footer' && (
        <AdminCard title="Footer" subtitle="Footer columns, branding and social URLs">
          <div className="space-y-5">
            <Field label="Description" value={footer?.description ?? ''} onChange={(v) => setFooter({ ...footer, description: v })} textarea />
            <ImageUploader label="Logo" value={footer?.logo ?? ''} onChange={(v) => setFooter({ ...footer, logo: v })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Discover Column Title" value={footer?.discoverTitle ?? ''} onChange={(v) => setFooter({ ...footer, discoverTitle: v })} />
              <Field label="Quick Links Column Title" value={footer?.quickLinksTitle ?? ''} onChange={(v) => setFooter({ ...footer, quickLinksTitle: v })} />
              <Field label="About Column Title" value={footer?.aboutTitle ?? ''} onChange={(v) => setFooter({ ...footer, aboutTitle: v })} />
              <Field label="Top Destinations Column Title" value={footer?.topDestinationsTitle ?? ''} onChange={(v) => setFooter({ ...footer, topDestinationsTitle: v })} />
            </div>

            {([
              ['DISCOVER', 'discover'],
              ['QUICK LINKS', 'quickLinks'],
              ['ABOUT', 'about'],
              ['TOP DESTINATIONS', 'topDestinations'],
            ] as const).map(([heading, key]) => (
              <div key={key} className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{heading}</h4>
                {(footer?.[key] ?? []).map((item: any, i: number) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      placeholder="Label"
                      value={item.label}
                      onChange={(e) => {
                        const arr = [...footer[key]]; arr[i] = { ...arr[i], label: e.target.value };
                        setFooter({ ...footer, [key]: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                    <input
                      placeholder="href (use {locale})"
                      value={item.href}
                      onChange={(e) => {
                        const arr = [...footer[key]]; arr[i] = { ...arr[i], href: e.target.value };
                        setFooter({ ...footer, [key]: arr });
                      }}
                      className={`${ADMIN_INPUT_CLASS} font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setFooter({ ...footer, [key]: footer[key].filter((_: any, idx: number) => idx !== i) })}
                      className={ADMIN_BTN_ICON_DANGER}
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setFooter({ ...footer, [key]: [...(footer?.[key] || []), { label: '', href: '' }] })}
                  className={ADMIN_BTN_SECONDARY}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Link
                </button>
              </div>
            ))}

            <div className={`${ADMIN_SUBCARD_CLASS} space-y-2.5`}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">SOCIAL LINKS</h4>
              <p className="text-[11px] text-slate-400">Icons appear below the footer description. Leave a URL empty to hide an icon.</p>
              <div className="space-y-2">
                {['Facebook', 'Instagram', 'TikTok', 'X', 'Pinterest'].map((platform) => (
                  <div key={platform} className="flex gap-3 items-center">
                    <span className="w-24 text-xs font-medium text-slate-600">{platform}</span>
                    <input
                      placeholder="https://..."
                      value={(footer?.socials ?? []).find((s: any) => s.platform === platform)?.url ?? ''}
                      onChange={(e) => {
                        const arr = [...(footer?.socials ?? [])];
                        const idx = arr.findIndex((s: any) => s.platform === platform);
                        if (idx >= 0) arr[idx] = { ...arr[idx], url: e.target.value };
                        else arr.push({ platform, url: e.target.value });
                        setFooter({ ...footer, socials: arr });
                      }}
                      className={ADMIN_INPUT_CLASS}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <SaveButton onClick={() => saveSection('footer', footer)} saving={saving} />
        </AdminCard>
      )}

      {activeTab === 'side_menu' && (
        <AdminCard title="Side Menu" subtitle="Manage the sections and links in the sidebar navigation menu.">
          <div className="space-y-4">
            {(sideMenu?.sections ?? []).map((section: any, si: number) => (
              <div key={si} className={`${ADMIN_SUBCARD_CLASS} space-y-3`}>
                <div className="flex items-center gap-2">
                  <input
                    placeholder="Section Title"
                    value={section.title}
                    onChange={(e) => {
                      const arr = [...sideMenu.sections]; arr[si] = { ...arr[si], title: e.target.value };
                      setSideMenu({ ...sideMenu, sections: arr });
                    }}
                    className={`${ADMIN_INPUT_CLASS} font-semibold`}
                  />
                  <button
                    type="button"
                    onClick={() => setSideMenu({ ...sideMenu, sections: sideMenu.sections.filter((_: any, idx: number) => idx !== si) })}
                    className={ADMIN_BTN_ICON_DANGER}
                    title="Remove Section"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2 pl-3 border-l-2 border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Links</p>
                  {section.items.map((item: any, ii: number) => (
                    <div key={ii} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                      <input
                        placeholder="Label"
                        value={item.label}
                        onChange={(e) => {
                          const arr = [...sideMenu.sections]; const items = [...arr[si].items]; items[ii] = { ...items[ii], label: e.target.value };
                          arr[si] = { ...arr[si], items }; setSideMenu({ ...sideMenu, sections: arr });
                        }}
                        className={`${ADMIN_INPUT_CLASS} sm:w-40`}
                      />
                      <select
                        value={item.icon}
                        onChange={(e) => {
                          const arr = [...sideMenu.sections]; const items = [...arr[si].items]; items[ii] = { ...items[ii], icon: e.target.value };
                          arr[si] = { ...arr[si], items }; setSideMenu({ ...sideMenu, sections: arr });
                        }}
                        className={`${ADMIN_SELECT_CLASS} sm:w-36`}
                      >
                        <option value="">None</option>
                        {['Compass', 'BookOpen', 'Info', 'MapPin', 'Mountain', 'Home', 'TreePine', 'Sailboat', 'Sunrise', 'Globe', 'Heart', 'Star', 'Search', 'Image', 'Settings', 'User'].map(icon => (
                          <option key={icon} value={icon}>{icon}</option>
                        ))}
                      </select>
                      <input
                        placeholder="href (use {locale})"
                        value={item.href}
                        onChange={(e) => {
                          const arr = [...sideMenu.sections]; const items = [...arr[si].items]; items[ii] = { ...items[ii], href: e.target.value };
                          arr[si] = { ...arr[si], items }; setSideMenu({ ...sideMenu, sections: arr });
                        }}
                        className={`${ADMIN_INPUT_CLASS} font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const arr = [...sideMenu.sections]; arr[si] = { ...arr[si], items: arr[si].items.filter((_: any, idx: number) => idx !== ii) };
                          setSideMenu({ ...sideMenu, sections: arr });
                        }}
                        className={ADMIN_BTN_ICON_DANGER}
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const arr = [...sideMenu.sections]; arr[si] = { ...arr[si], items: [...arr[si].items, { label: '', icon: 'Compass', href: '' }] };
                      setSideMenu({ ...sideMenu, sections: arr });
                    }}
                    className={ADMIN_BTN_SECONDARY}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Link
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setSideMenu({ ...sideMenu, sections: [...(sideMenu?.sections || []), { title: '', items: [] }] })}
              className={ADMIN_BTN_SECONDARY}
            >
              <Plus className="w-3.5 h-3.5" /> Add Section
            </button>
          </div>
          <SaveButton onClick={() => saveSection('side_menu', sideMenu)} saving={saving} />
        </AdminCard>
      )}

      {activeTab === 'ads' && (
        <AdminCard title="Ads" subtitle="Paste ad script code to display a banner in the article sidebar.">
          <div className="space-y-4">
            <div>
              <label className={ADMIN_LABEL_CLASS}>Sidebar Ad Script</label>
              <textarea
                value={ads?.sidebarScript ?? ''}
                onChange={(e) => setAds({ ...ads, sidebarScript: e.target.value })}
                rows={8}
                placeholder="Paste your ad script here..."
                className={`${ADMIN_TEXTAREA_CLASS} font-mono text-xs`}
              />
              <p className="text-[11px] text-slate-400 mt-1">This script will render in the article sidebar below the Table of Contents and recent articles.</p>
            </div>
            <div>
              <label className={ADMIN_LABEL_CLASS}>Sidebar Ad Script 2</label>
              <textarea
                value={ads?.sidebarScript2 ?? ''}
                onChange={(e) => setAds({ ...ads, sidebarScript2: e.target.value })}
                rows={8}
                placeholder="Paste your second ad script here..."
                className={`${ADMIN_TEXTAREA_CLASS} font-mono text-xs`}
              />
              <p className="text-[11px] text-slate-400 mt-1">This script will render in the article sidebar right after the Explore block.</p>
            </div>
          </div>
          <SaveButton onClick={() => saveSection('ads', ads)} saving={saving} />
        </AdminCard>
      )}
    </div>
  );
}

function Field({ label, value, onChange, textarea, maxLength }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean; maxLength?: number }) {
  return (
    <div>
      <label className={ADMIN_LABEL_CLASS}>{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} maxLength={maxLength} className={ADMIN_TEXTAREA_CLASS} />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} className={ADMIN_INPUT_CLASS} />
      )}
    </div>
  );
}

function SaveButton({ onClick, saving }: { onClick: () => void; saving: boolean }) {
  return (
    <div className="mt-5 pt-4 border-t border-slate-100">
      <button type="button" onClick={onClick} disabled={saving} className={ADMIN_BTN_PRIMARY}>
        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        Save
      </button>
    </div>
  );
}
