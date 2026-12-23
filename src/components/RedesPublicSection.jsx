import React from 'react';
import {
  Heart,
  Eye,
  MessageCircle,
  Send,
  Play,
  ExternalLink,
} from 'lucide-react';
import { SocialPostCover } from './RedesModals';

const TABS = [
  { id: 'todos', label: 'Todos' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'youtube', label: 'YouTube' },
];

const PLATFORM_LABELS = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
};

function formatCount(val) {
  const num = Number(val);
  if (Number.isFinite(num) && num >= 0 && String(val ?? '').trim() !== '') {
    return num.toLocaleString('en-US');
  }
  return String(val ?? '0');
}

function AvatarBadge({ src, alt, bg = '#29180d' }) {
  const [failed, setFailed] = React.useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid #e6ddd3',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        width: '28px',
        height: '28px',
        borderRadius: '50%',
        backgroundColor: bg,
        color: '#ffffff',
        fontSize: '0.66rem',
        fontWeight: 800,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        letterSpacing: '0.02em',
      }}
    >
      JP
    </span>
  );
}

function UnifiedOrTikTokCard({ item }) {
  const platKey = String(item.red_social || 'tiktok').toLowerCase();
  const platLabel = PLATFORM_LABELS[platKey] || 'Red Social';
  const isVideo = platKey === 'tiktok' || platKey === 'youtube';
  const hasViews = Number(item.vistas || 0) > 0;
  const hasComments = Number(item.comments || 0) > 0;

  return (
    <div className="redes-card redes-card--overlay">
      <div className="redes-card-media-wrap">
        <SocialPostCover
          imageUrl={item.image_url}
          seed={item.id || item.content}
          height="100%"
        />

        <span className="redes-platform-pill">{platLabel}</span>

        {isVideo && (
          <a
            href={item.link || '#'}
            target="_blank"
            rel="noreferrer"
            aria-label={`Reproducir en ${platLabel}`}
            className="redes-play-circle"
          >
            <Play size={16} fill="#1c140f" color="#1c140f" style={{ marginLeft: '2px' }} />
          </a>
        )}

        <div className="redes-card-gradient-overlay">
          <div className="redes-overlay-author">{item.author_name || 'JUFRA Pomalca'}</div>
          <p className="redes-overlay-caption">{item.content || 'Publicación oficial de JUFRA Pomalca'}</p>
          <div className="redes-overlay-stats">
            <span className="redes-stat-chip">
              <Heart size={13} fill="#ef4444" color="#ef4444" />
              <span>{formatCount(item.likes || 0)}</span>
            </span>
            {hasViews && (
              <span className="redes-stat-chip">
                <Eye size={13} color="#e7ded4" />
                <span>{formatCount(item.vistas)}</span>
              </span>
            )}
            {!hasViews && hasComments && (
              <span className="redes-stat-chip">
                <MessageCircle size={13} color="#e7ded4" />
                <span>{formatCount(item.comments)}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="redes-card-footer">
        <a
          href={item.link || '#'}
          target="_blank"
          rel="noreferrer"
          className="redes-cta-btn redes-cta-btn--neutral"
        >
          <span>Ver en {platLabel}</span>
          <ExternalLink size={12} strokeWidth={2.2} />
        </a>
      </div>
    </div>
  );
}

function InstagramCard({ post }) {
  return (
    <div className="redes-card redes-card--social">
      <div className="redes-ig-header">
        <div className="redes-author-row">
          <AvatarBadge src={post.userIcon} alt={post.username || 'JUFRA Pomalca'} bg="#29180d" />
          <span className="redes-author-name">{post.username || 'JUFRA Pomalca'}</span>
        </div>
        <span className="redes-card-date">{post.date || ''}</span>
      </div>

      <div className="redes-ig-media">
        <SocialPostCover
          imageUrl={post.image}
          seed={post.id || post.caption}
          height="100%"
        />
      </div>

      <div className="redes-ig-body">
        <div className="redes-ig-actions-row">
          <div className="redes-ig-icons">
            <Heart size={15} color="#c2410c" strokeWidth={2} />
            <MessageCircle size={15} color="#57534e" strokeWidth={1.9} />
            <Send size={14} color="#57534e" strokeWidth={1.9} />
          </div>
          <span className="redes-ig-likes">{formatCount(post.likes || 0)} Me gusta</span>
        </div>

        <p className="redes-ig-caption">
          <strong>{post.username || 'JUFRA Pomalca'}</strong>{' '}
          {post.caption || ''}
        </p>

        <a
          href={post.link || '#'}
          target="_blank"
          rel="noreferrer"
          className="redes-cta-btn redes-cta-btn--neutral"
        >
          <span>Ver en Instagram</span>
          <ExternalLink size={12} strokeWidth={2.2} />
        </a>
      </div>
    </div>
  );
}

function FacebookCard({ post }) {
  return (
    <div className="redes-card redes-card--social">
      <div className="redes-fb-header">
        <AvatarBadge src={post.pageIcon} alt={post.pageName || 'JUFRA Pomalca'} bg="#0284c7" />
        <div style={{ minWidth: 0 }}>
          <div className="redes-author-name">{post.pageName || 'JUFRA Pomalca'}</div>
          <div className="redes-card-date">{post.date || ''}</div>
        </div>
      </div>

      <div className="redes-fb-media">
        <SocialPostCover
          imageUrl={post.image}
          seed={post.id || post.content}
          height="100%"
        />
      </div>

      <div className="redes-fb-body">
        <p className="redes-fb-caption">{post.content || ''}</p>

        <div className="redes-fb-stats">
          <span className="redes-stat-chip">
            <Heart size={13} color="#1877f2" />
            <span>{formatCount(post.likes || 0)}</span>
          </span>
          <span className="redes-stat-chip">
            <MessageCircle size={13} color="#78716c" />
            <span>{formatCount(post.comments || 0)}</span>
          </span>
        </div>

        <a
          href={post.link || '#'}
          target="_blank"
          rel="noreferrer"
          className="redes-cta-btn redes-cta-btn--fb"
        >
          <span>Ver en Facebook</span>
          <ExternalLink size={12} strokeWidth={2.2} />
        </a>
      </div>
    </div>
  );
}

function YouTubeCard({ video }) {
  return (
    <div className="redes-card redes-card--youtube">
      <div className="redes-yt-media">
        <SocialPostCover
          imageUrl={video.thumbnail}
          seed={video.id || video.title}
          height="100%"
        />
        <a
          href={video.link || '#'}
          target="_blank"
          rel="noreferrer"
          aria-label="Ver video en YouTube"
          className="redes-yt-play"
        >
          <Play size={15} fill="#ffffff" color="#ffffff" style={{ marginLeft: '2px' }} />
        </a>
      </div>

      <div className="redes-yt-body">
        <div>
          <h3 className="redes-yt-title">{video.title || 'Video JUFRA Pomalca'}</h3>
          <div className="redes-yt-meta">
            <span>{video.channelName || 'JUFRA Pomalca'}</span>
            <span>·</span>
            <span>{formatCount(video.views || 0)} vistas</span>
            {video.date && (
              <>
                <span>·</span>
                <span>{video.date}</span>
              </>
            )}
          </div>
        </div>

        <a
          href={video.link || '#'}
          target="_blank"
          rel="noreferrer"
          className="redes-cta-btn redes-cta-btn--yt"
        >
          <span>Ver video</span>
          <ExternalLink size={12} strokeWidth={2.2} />
        </a>
      </div>
    </div>
  );
}

const RedesPublicSection = ({ activeSocialTab, setActiveSocialTab, socialPosts }) => {
  const activeItems = socialPosts?.[activeSocialTab] || [];

  return (
    <section id="redes" className="redes-section">
      <div className="redes-container">
        {/* Cabecera */}
        <div className="redes-header">
          <div>
            <div className="redes-kicker">Nuestras Redes</div>
            <h2 className="redes-title">Últimas publicaciones oficiales</h2>
          </div>

          <div className="redes-tabs-pill" role="tablist" aria-label="Filtrar publicaciones por red social">
            {TABS.map((tab) => {
              const isActive = activeSocialTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveSocialTab(tab.id)}
                  className={`redes-tab-btn ${isActive ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeItems.length === 0 ? (
          <div className="redes-empty">
            No hay publicaciones activas en esta red por el momento.
          </div>
        ) : (
          <div className="social-carousel hide-scrollbar redes-carousel-grid">
            {activeSocialTab === 'todos' &&
              activeItems.map((item) => (
                <UnifiedOrTikTokCard key={`todos-${item.id}`} item={item} />
              ))}

            {activeSocialTab === 'tiktok' &&
              activeItems.map((video) => (
                <UnifiedOrTikTokCard
                  key={`tk-${video.id}`}
                  item={{
                    id: video.id,
                    red_social: 'tiktok',
                    author_name: video.username,
                    content: video.description,
                    image_url: video.thumbnail,
                    likes: video.likes,
                    vistas: video.vistas,
                    link: video.link,
                  }}
                />
              ))}

            {activeSocialTab === 'instagram' &&
              activeItems.map((post) => (
                <InstagramCard key={`ig-${post.id}`} post={post} />
              ))}

            {activeSocialTab === 'facebook' &&
              activeItems.map((post) => (
                <FacebookCard key={`fb-${post.id}`} post={post} />
              ))}

            {activeSocialTab === 'youtube' &&
              activeItems.map((video) => (
                <YouTubeCard key={`yt-${video.id}`} video={video} />
              ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default RedesPublicSection;
