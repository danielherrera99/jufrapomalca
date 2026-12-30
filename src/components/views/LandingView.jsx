import { getImageUrl } from '../../config/api';
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, ChevronRight, Sun, HeartHandshake, Globe, ArrowUpRight, MapPin, Search, ExternalLink, Smartphone, Download, X } from 'lucide-react';
import api from '../../config/api';
import { DEPARTAMENTOS_MAPA } from '../../config/mapData';
import SafeImage from '../SafeImage';
import HeroCarousel from '../HeroCarousel';
import HeroQuickModal from '../HeroQuickModal';
import QuienesSomosPublicSection from '../QuienesSomosPublicSection';
import GaleriaPublicSection from '../GaleriaPublicSection';
import FamiliaFranciscanaPublicSection from '../FamiliaFranciscanaPublicSection';
import RedesPublicSection from '../RedesPublicSection';

const SendArrowIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m22 2-7 20-4-9-9-4Z" />
    <path d="M22 2 11 13" />
  </svg>
);

const JoinFormFields = ({ data, onChange, textareaMinHeight = '90px', compact = false }) => {
  const rowGap = compact ? '1rem' : '1.15rem';
  const labelStyle = {
    display: 'block',
    fontSize: compact ? '0.84rem' : '0.85rem',
    fontWeight: '600',
    color: '#44403c',
    marginBottom: compact ? '0.4rem' : '0.45rem'
  };

  return (
    <>
      <div style={{ marginBottom: rowGap }}>
        <label style={labelStyle}>Nombre Completo</label>
        <input
          type="text"
          required
          placeholder="Ej: Francisco Asís"
          value={data.nombre}
          onChange={(e) => onChange({ ...data, nombre: e.target.value })}
          className="contacto-input-field"
        />
      </div>

      <div className="contacto-inputs-edad-tel" style={{ marginBottom: rowGap }}>
        <div>
          <label style={labelStyle}>Edad</label>
          <input
            type="number"
            required
            min="12"
            max="40"
            placeholder="Ej: 22"
            value={data.edad}
            onChange={(e) => onChange({ ...data, edad: e.target.value })}
            className="contacto-input-field"
          />
        </div>
        <div>
          <label style={labelStyle}>Teléfono / WhatsApp</label>
          <input
            type="tel"
            required
            placeholder="Ej: 900 000 000"
            value={data.telefono}
            onChange={(e) => onChange({ ...data, telefono: e.target.value })}
            className="contacto-input-field"
          />
        </div>
      </div>

      <div style={compact ? { marginBottom: '1.4rem' } : undefined}>
        <label style={labelStyle}>
          Déjanos un mensaje <span style={{ color: '#a8a29e', fontWeight: '400' }}>(Opcional)</span>
        </label>
        <textarea
          placeholder="Ej: Me gustaría unirme a la fraternidad..."
          value={data.mensaje}
          onChange={(e) => onChange({ ...data, mensaje: e.target.value })}
          className="contacto-input-field"
          style={{ minHeight: textareaMinHeight, resize: 'vertical' }}
        />
      </div>
    </>
  );
};

// Datos para la sección unificada: Historia, etapas y símbolos franciscanos
const historiaItems = [
  {
    year: '2000',
    badgeColor: '#c2410c',
    title: 'Fundación de la Fraternidad',
    description: 'El 18 de mayo de 2000 nace JUFRA Pomalca por iniciativa de jóvenes catecúmenos liderados por Raúl Tantaleán y guiados por el párroco Pedro Delfín Vidalón. El 8 de octubre es presentada oficialmente a la población.'
  },
  {
    year: '2019',
    badgeColor: '#d97706',
    title: 'Camino al Reconocimiento',
    description: 'El hermano Jean Pierre Juárez asume el cargo de coordinador e inicia, junto a su consejo, la búsqueda activa del reconocimiento e integración canónica e histórica formal ante la Orden Franciscana Seglar (OFS).'
  },
  {
    year: '2024',
    badgeColor: '#16a34a',
    title: 'Reconocimiento Oficial OFS',
    description: 'El 3 de enero de 2024, tras cumplir con las Constituciones Generales, se promulga el decreto de reconocimiento formal de JUFRA Pomalca y se convoca a elecciones para conformar el primer consejo electivo oficial.'
  },
  {
    year: '2026',
    badgeColor: '#0284c7',
    title: 'Innovación e Impacto Digital',
    description: 'Consolidación de la fraternidad a nivel nacional y lanzamiento oficial del portal web institucional y aplicación móvil de JUFRA Pomalca, digitalizando la asistencia, gestión interna y la comunicación fraterna.'
  }
];

const etapasItems = [
  {
    numero: '01',
    symbol: '🌱',
    title: 'Iniciado',
    shortDesc: 'Tiempo de acercamiento, descubrimiento y conocimiento...',
    fullDesc: 'Tiempo de acercamiento, descubrimiento y conocimiento inicial de la Fraternidad y del hermoso carisma franciscano.',
    checkpoints: [
      'Participación en los encuentros dominicales a las 5:00 PM',
      'Acogida fraterna e integración con la comunidad juvenil',
      'Primer acercamiento a la vida de San Francisco y Santa Clara'
    ]
  },
  {
    numero: '02',
    symbol: '🌿',
    title: 'Aceptado',
    shortDesc: 'Etapa de formación y discernimiento profundo de la vocació...',
    fullDesc: 'Etapa de formación y discernimiento profundo de la vocación, participando activamente en la vida y misión fraterna.',
    checkpoints: [
      'Profundización en los escritos y espiritualidad franciscana',
      'Participación activa en apostolados, misiones y servicios fraternos',
      'Discernimiento vocacional con acompañamiento del formador'
    ]
  },
  {
    numero: '03',
    symbol: '🌳',
    title: 'Comprometido',
    shortDesc: 'Promesa formal ante Dios y la Iglesia de vivir el Santo Evangeli...',
    fullDesc: 'Promesa formal ante Dios y la Iglesia de vivir el Santo Evangelio a la manera de San Francisco de Asís.',
    checkpoints: [
      'Celebración de la Promesa pública ante Dios y la Iglesia',
      'Compromiso activo de vivir el Evangelio en la vida cotidiana',
      'Participación plena en el consejo y liderazgo de la fraternidad'
    ]
  }
];

const simbolosItems = [
  {
    title: 'La Tau',
    image: '/assets/simbolos/tau.jpg',
    color: '#c2410c',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6h16" />
        <path d="M12 6v14" />
      </svg>
    ),
    description: 'Es el signo de salvación y humildad que San Francisco adoptó como propia firma. Representa la cruz y nuestro profundo deseo de conversión.'
  },
  {
    title: 'Cristo de San Damián',
    image: '/assets/simbolos/san_damian.jpg',
    color: '#d97706',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    ),
    description: 'Es el ícono bizantino desde el cual Jesús le habló a Francisco pidiéndole: "Ve y repara mi Iglesia".'
  },
  {
    title: 'Corona Seráfica',
    image: '/assets/simbolos/corona.png',
    color: '#0284c7',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
      </svg>
    ),
    description: 'Conocida también como el Rosario Franciscano. Consiste en 7 misterios que meditan sobre las 7 alegrías de la Virgen María.'
  },
  {
    title: 'El Escapulario',
    image: '/assets/simbolos/escapulario.png',
    color: '#78350f',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="4" width="14" height="16" rx="2" />
        <path d="M9 9h6" />
        <path d="M9 13h6" />
      </svg>
    ),
    description: 'Es una forma abreviada de llevar el hábito de penitencia. Significa consagración, devoción mariana y pertenencia a la gran familia franciscana.'
  },
  {
    title: 'Cordón de los 3 Nudos',
    image: '/assets/simbolos/cordon.png',
    color: '#16a34a',
    iconSvg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12h18" />
        <circle cx="7" cy="12" r="2.5" fill="currentColor" />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        <circle cx="17" cy="12" r="2.5" fill="currentColor" />
      </svg>
    ),
    description: 'Representa nuestra atadura a Cristo. Sus tres nudos nos recuerdan permanentemente los votos franciscanos: Pobreza, Obediencia y Castidad.'
  }
];

const LandingView = () => {
  const navigate = useNavigate();
  const [heroSlides, setHeroSlides] = useState([]);
  const [quickModalSlide, setQuickModalSlide] = useState(null);
  const [config, setConfig] = useState({
    heroEstilo: 'carrusel',
    heroTitle: 'JUFRA Pomalca',
    heroSubtitle: 'Siguiendo los pasos de San Francisco de Asís y Santa Clara...',
    mision: 'Cultivando la fe a través de la oración y el encuentro fraterno, llevando el Evangelio a la vida cotidiana.',
    vision: 'Preparándonos para ser instrumentos de paz en el mundo actual, siendo luz en nuestra comunidad.',
    valores: 'Viviendo en comunidad, compartiendo la alegría de ser hermanos y sirviendo con humildad.',
    fraseInspiradora: 'Empieza por hacer lo necesario, luego lo que es posible, y de pronto estarás haciendo lo imposible.',
    autorFrase: 'San Francisco de Asís',
    emailContacto: 'jufrapomalca@gmail.com',
    telefonoContacto: '+51 981 574 685',
    mapQuery: 'Parroquia María del Perpetuo Socorro, Pomalca',
    familiaTitulo: 'Orden Franciscana Seglar (OFS)',
    familiaDescripcion: 'Caminamos junto a nuestros hermanos mayores de la OFS, compartiendo el mismo ideal de vida y misión en la Iglesia.',
    facebookUrl: '',
    instagramUrl: '',
    whatsappUrl: '',
    tiktokUrl: '',
    youtubeUrl: ''
  });
  const [eventos, setEventos] = useState([]);
  const [selectedEvento, setSelectedEvento] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Estados para JUFRA en el Perú
  const [fraternidades, setFraternidades] = useState([]);
  const [loadingFrat, setLoadingFrat] = useState(true);
  const [selectedDepto, setSelectedDepto] = useState('todos');
  const [selectedZona, setSelectedZona] = useState('todas');
  const [searchFrat, setSearchFrat] = useState('');
  const [hoveredDepto, setHoveredDepto] = useState(null);
  
  // Modal de Interés
  const [isInterestModalOpen, setIsInterestModalOpen] = useState(false);
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [appApkMeta, setAppApkMeta] = useState({ qrDataUrl: '', sizeMb: null });
  const [interestData, setInterestData] = useState({ nombre: '', edad: '', telefono: '', mensaje: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Estado para el formulario directo "Únete a nuestra fraternidad"
  const [contactoForm, setContactoForm] = useState({
    nombre: '',
    edad: '',
    telefono: '',
    mensaje: ''
  });
  const [contactoSubmitting, setContactoSubmitting] = useState(false);
  const [contactoSuccess, setContactoSuccess] = useState(false);
  const [contactoError, setContactoError] = useState('');
  const [contactoSubmittedName, setContactoSubmittedName] = useState('');

  const handleContactoSubmit = async (e) => {
    e.preventDefault();
    if (!contactoForm.nombre.trim() || !contactoForm.edad || !contactoForm.telefono.trim()) return;
    setContactoSubmitting(true);
    setContactoError('');
    try {
      await api.post('/solicitudes', {
        nombre: contactoForm.nombre.trim(),
        edad: Number(contactoForm.edad),
        telefono: contactoForm.telefono.trim(),
        mensaje: (contactoForm.mensaje || '').trim()
      });
      setContactoSubmittedName(contactoForm.nombre.trim());
      setContactoSuccess(true);
    } catch (error) {
      console.error('Error al enviar solicitud de contacto:', error);
      setContactoError('Hubo un error al enviar tus datos. Por favor, intenta de nuevo o contáctanos por WhatsApp.');
    } finally {
      setContactoSubmitting(false);
    }
  };

  const handleResetContacto = () => {
    setContactoForm({
      nombre: '',
      edad: '',
      telefono: '',
      mensaje: ''
    });
    setContactoError('');
    setContactoSuccess(false);
  };

  // Modal Promo
  const [showPromoModal, setShowPromoModal] = useState(false);

  // Scroll & ScrollSpy states
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('inicio');

  // Pestaña activa en "Historia, etapas y símbolos franciscanos"
  const [activeCaminoTab, setActiveCaminoTab] = useState('historia'); // 'historia' | 'etapas' | 'simbolos'
  const [activeEtapaIndex, setActiveEtapaIndex] = useState(0); // 0 (Iniciado), 1 (Aceptado), 2 (Comprometido)

  const [activeCategory, setActiveCategory] = useState('todas');
  const [galleryItems, setGalleryItems] = useState([]);
  const [miembros, setMiembros] = useState([]);

  useEffect(() => {
    const fetchGaleria = async () => {
      try {
        const { data } = await api.get('/galeria-web');
        if (data.success) {
          setGalleryItems(data.galeria);
        }
      } catch (err) {
        console.error('Error fetching galeria', err);
      }
    };
    
    const fetchMiembros = async () => {
      try {
        const { data } = await api.get('/quienes-somos');
        if (data.success) {
          setMiembros(data.data);
        }
      } catch (err) {
        console.error('Error fetching quienes somos', err);
      }
    };

    fetchGaleria();
    fetchMiembros();
  }, []);

  const [activeSocialTab, setActiveSocialTab] = useState('todos');

  const [socialPosts, setSocialPosts] = useState({
    todos: [],
    facebook: [],
    instagram: [],
    tiktok: [],
    youtube: []
  });

  useEffect(() => {
    const fetchRedes = async () => {
      try {
        const { data } = await api.get('/redes/landing');
        if (data.posts) {
          const postsForTodos = data.posts.filter(p => p.mostrar_en_todos === true);
          const activeTabPosts = data.posts.filter(p => p.activo !== false);
          
          setSocialPosts({
            todos: postsForTodos,
            facebook: activeTabPosts.filter(p => p.red_social === 'facebook').map(p => ({
              id: p.id,
              pageName: p.author_name,
              pageIcon: p.author_icon,
              date: p.date_text,
              content: p.content,
              image: p.image_url,
              likes: p.likes,
              comments: p.comments,
              link: p.link
            })),
            instagram: activeTabPosts.filter(p => p.red_social === 'instagram').map(p => ({
              id: p.id,
              username: p.author_name,
              userIcon: p.author_icon,
              image: p.image_url,
              likes: p.likes,
              caption: p.content,
              date: p.date_text,
              link: p.link
            })),
            tiktok: activeTabPosts.filter(p => p.red_social === 'tiktok').map(p => ({
              id: p.id,
              username: p.author_name,
              description: p.content,
              thumbnail: p.image_url,
              likes: p.likes,
              vistas: p.vistas || 0,
              date: p.date_text,
              link: p.link
            })),
            youtube: activeTabPosts.filter(p => p.red_social === 'youtube').map(p => ({
              id: p.id,
              channelName: p.author_name,
              channelIcon: p.author_icon,
              title: p.content,
              thumbnail: p.image_url,
              views: (Number(p.vistas) > 0 ? p.vistas : p.likes) || 0,
              date: p.date_text,
              link: p.link
            }))
          });
        }
      } catch (err) {
        console.error('Error fetching redes', err);
      }
    };

    const fetchEventos = async () => {
      try {
        const { data } = await api.get('/eventos/web');
        if (data.eventos) {
          setEventos(data.eventos);
        }
      } catch (err) {
        console.error('Error fetching eventos', err);
      }
    };

    fetchRedes();
    fetchEventos();
  }, []);
  const filteredGalleryItems = activeCategory === 'todas'
    ? galleryItems
    : galleryItems.filter(item => item.categoria === activeCategory);

  const handleInterestSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      await api.post('/solicitudes', {
        nombre: interestData.nombre,
        edad: interestData.edad,
        telefono: interestData.telefono,
        mensaje: interestData.mensaje
      });
      setSubmitSuccess(true);
    } catch (error) {
      setErrorMessage('Hubo un error al enviar tus datos. Por favor, intenta de nuevo o contáctanos por WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      // 1. Transparent to solid/blurred background
      if (window.scrollY > 50) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      // 2. Active Section Spy
      const sections = ['inicio', 'mision', 'historia', 'quienes-somos', 'galeria', 'eventos', 'nacional', 'contacto'];
      const scrollPosition = window.scrollY + 200; // Offset for navbar

      for (const section of sections) {
        const el = document.getElementById(section);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const normalizeString = (str) => {
    if (!str) return '';
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  };

  const activeDeptos = useMemo(() => {
    const list = fraternidades.map(f => f.departamento).filter(Boolean);
    return [...new Set(list)].sort();
  }, [fraternidades]);

  const filteredFraternidades = useMemo(() => {
    return fraternidades.filter(f => {
      // 1. Search match
      if (searchFrat.trim()) {
        const query = searchFrat.toLowerCase();
        const matchesName = f.nombre?.toLowerCase().includes(query);
        const matchesParish = f.parroquia?.toLowerCase().includes(query);
        const matchesContact = f.contacto?.toLowerCase().includes(query);
        if (!matchesName && !matchesParish && !matchesContact) return false;
      }

      // 2. Zone match
      if (selectedZona !== 'todas' && f.zona !== selectedZona) return false;

      // 3. Depto match
      if (selectedDepto !== 'todos') {
        if (normalizeString(f.departamento) !== normalizeString(selectedDepto)) return false;
      }

      return true;
    });
  }, [fraternidades, searchFrat, selectedZona, selectedDepto]);

  const getWhatsAppLink = (tel, nombre) => {
    if (!tel) return '';
    const cleanNumber = tel.replace(/\D/g, '');
    const finalNumber = cleanNumber.length === 9 ? `51${cleanNumber}` : cleanNumber;
    const message = `¡Paz y Bien! Deseo contactarme con la Fraternidad ${nombre} de JUFRA en el Perú. 🕊️`;
    return `https://wa.me/${finalNumber}?text=${encodeURIComponent(message)}`;
  };

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await api.get('/web-config');
        if (res.data.success) {
          const fetchedConfig = res.data.data || {};
          setConfig(prev => ({ ...prev, ...fetchedConfig }));
          setAppApkMeta({
            qrDataUrl: res.data.appApkQr || '',
            sizeMb: res.data.appSizeMb || null
          });
          if (Array.isArray(res.data.heroSlides)) {
            setHeroSlides(res.data.heroSlides);
          }
          
          if (fetchedConfig.promoActiva) {
            const hasSeenPromo = sessionStorage.getItem('promoVisto');
            if (!hasSeenPromo) {
              setShowPromoModal(true);
              sessionStorage.setItem('promoVisto', 'true');
            }
          }
        }
      } catch (err) {
        console.error('Error al cargar config web:', err);
      }
    };
    fetchConfig();
  }, []);

  useEffect(() => {
    const fetchFraternidades = async () => {
      try {
        const res = await api.get('/fraternidades');
        if (res.data.success) {
          setFraternidades(res.data.data);
        }
      } catch (err) {
        console.error('Error al cargar fraternidades:', err);
      } finally {
        setLoadingFrat(false);
      }
    };
    fetchFraternidades();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const eventosRes = await api.get('/eventos');
        
        if (eventosRes.data.success) {
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          const proximos = eventosRes.data.data
            .filter(e => {
              const eventDate = parseEventDate(e.fecha);
              const isFuture = eventDate ? eventDate >= todayStart : false;
              const isVisibleOnWeb = !e.visibilidad || e.visibilidad === 'web' || e.visibilidad === 'todos';
              return isFuture && isVisibleOnWeb;
            })
            .sort((a, b) => (parseEventDate(a.fecha)?.getTime() || 0) - (parseEventDate(b.fecha)?.getTime() || 0))
            .slice(0, 4);
          setEventos(proximos);
        }
      } catch (err) {
        console.error('Error al cargar datos:', err);
      }
    };
    fetchData();
  }, []);

  const parseEventDate = (dateStr) => {
    if (!dateStr) return null;
    const isoDateMatch = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDateMatch) {
      return new Date(Number(isoDateMatch[1]), Number(isoDateMatch[2]) - 1, Number(isoDateMatch[3]));
    }
    const parsed = new Date(dateStr);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const formatDate = (dateStr) => {
    const d = parseEventDate(dateStr);
    if (!d) return { day: '--', month: '' };
    const day = d.getDate();
    const month = d.toLocaleString('es-ES', { month: 'short' }).replace('.', '');
    return { day, month };
  };

  const formatFullEventDate = (dateStr) => {
    const d = parseEventDate(dateStr);
    if (!d) return 'Por confirmar';
    const formatted = d.toLocaleDateString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    return formatted.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
  };

  const handleHeroTarget = (target) => {
    const raw = (target || '').trim();
    if (!raw || raw === 'modal-unete') {
      setIsInterestModalOpen(true);
      return;
    }
    if (raw.startsWith('#')) {
      const section = document.getElementById(raw.slice(1));
      if (section) {
        const y = section.getBoundingClientRect().top + window.pageYOffset - 80;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
      return;
    }
    if (raw.startsWith('/')) {
      navigate(raw);
      return;
    }
    if (raw.startsWith('http')) {
      window.open(raw, '_blank', 'noopener,noreferrer');
    }
  };

  const useCarouselHero = config.heroEstilo !== 'editorial';

  const heroEssentialCards = (
    <div className="hero-highlights-grid">
      <div className="hero-highlight-card zoom-hover">
        <div className="hero-card-header">
          <span className="hero-card-label">Encuentro Semanal</span>
          <span className="hero-card-dot" style={{ backgroundColor: '#c2410c' }} />
        </div>
        <h4 className="hero-card-title">Domingos · 5:00 PM</h4>
        <p className="hero-card-subtitle">Salones de la Parroquia de Pomalca</p>
      </div>

      <div className="hero-highlight-card zoom-hover">
        <div className="hero-card-header">
          <span className="hero-card-label">Fundación Histórica</span>
          <span className="hero-card-dot" style={{ backgroundColor: '#d97706' }} />
        </div>
        <h4 className="hero-card-title">18 de mayo, 2000</h4>
        <p className="hero-card-subtitle">Reconocimiento oficial OFS · 2024</p>
      </div>

      <div className="hero-highlight-card zoom-hover">
        <div className="hero-card-header">
          <span className="hero-card-label">Etapas Formativas</span>
          <span className="hero-card-dot" style={{ backgroundColor: '#16a34a' }} />
        </div>
        <h4 className="hero-card-title">3 etapas vivas</h4>
        <p className="hero-card-subtitle">Iniciado · Aceptado · Comprometido</p>
      </div>

      <div className="hero-highlight-card zoom-hover">
        <div className="hero-card-header">
          <span className="hero-card-label">Comunión Nacional</span>
          <span className="hero-card-dot" style={{ backgroundColor: '#0284c7' }} />
        </div>
        <h4 className="hero-card-title">JUFRA Perú</h4>
        <p className="hero-card-subtitle">Región Norte · Diócesis de Chiclayo</p>
      </div>
    </div>
  );

  return (
    <div className="landing-layout-wrapper">
      {/* Navegación Pública */}
      <nav className={`landing-nav ${useCarouselHero ? 'landing-nav--overlay' : ''} ${isScrolled ? 'scrolled' : ''} ${isMenuOpen ? 'menu-open' : ''}`}>
          <Link to="/" className="logo">
            JUFRA POMALCA
          </Link>
          
          <button className="nav-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? '✕' : '☰'}
          </button>

          <div className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
            <a href="#mision" className={activeSection === 'mision' ? 'active' : ''} onClick={() => setIsMenuOpen(false)}>Misión</a>
            <a href="#historia" className={activeSection === 'historia' ? 'active' : ''} onClick={() => setIsMenuOpen(false)}>Camino</a>
            <a href="#quienes-somos" className={activeSection === 'quienes-somos' ? 'active' : ''} onClick={() => setIsMenuOpen(false)}>Nosotros</a>
            <a href="#galeria" className={activeSection === 'galeria' || activeSection === 'eventos' ? 'active' : ''} onClick={() => setIsMenuOpen(false)}>Actividades</a>
            <a href="#nacional" className={activeSection === 'nacional' ? 'active' : ''} onClick={() => setIsMenuOpen(false)}>Perú</a>
            <a 
              href="#contacto" 
              className="nav-btn-unete"
              onClick={() => setIsMenuOpen(false)}
              style={{
                backgroundColor: '#c2410c',
                color: '#ffffff',
                padding: '0.45rem 1.25rem',
                borderRadius: '10px',
                fontWeight: '700',
                fontSize: '0.88rem',
                textDecoration: 'none',
                boxShadow: '0 2px 8px rgba(194, 65, 12, 0.25)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: '0.5rem'
              }}
            >
              Únete
            </a>
          </div>
        </nav>

      <div className="landing-page animate-fade">
        {useCarouselHero ? (
          <>
            <HeroCarousel
              slides={heroSlides}
              onPrimaryAction={(slide) => handleHeroTarget(slide.primaryAction)}
              onQuickAction={(slide) => setQuickModalSlide(slide)}
              onInfoAction={(slide) => handleHeroTarget(slide.infoTarget || '#mision')}
            />

            <section className="hero-essentials-band">
              <div className="hero-essentials-inner">
                <div className="hero-essentials-head">
                  <span className="hero-essentials-heading">
                    <Compass size={17} color="#c2410c" />
                    <span>Lo esencial de nuestra fraternidad</span>
                  </span>
                  <a href="#historia" className="hero-essentials-link">
                    <span>Ver más</span>
                    <ChevronRight size={15} />
                  </a>
                </div>
                {heroEssentialCards}
              </div>
            </section>
          </>
        ) : (
          /* Hero Section Editorial (Estilo Foto 1) */
          <header id="inicio" className="hero-editorial">
            <div className="hero-editorial-grid">
              {/* Columna Izquierda: Información Principal */}
              <div className="hero-editorial-left">
                <span className="hero-editorial-tagline reveal-title">
                  Fraternidad juvenil católica · Pomalca, Lambayeque
                </span>
                
                <h1 className="hero-editorial-title reveal-title">
                  Juventud Franciscana <br className="hero-title-break" />
                  de Pomalca
                </h1>

                <p className="hero-editorial-subtitle reveal-subtitle">
                  {config.heroSubtitle && !config.heroSubtitle.endsWith('...')
                    ? config.heroSubtitle
                    : 'Siguiendo los pasos de San Francisco de Asís y Santa Clara, viviendo el Evangelio en fraternidad, alegría y servicio desde nuestra comunidad.'}
                </p>

                <div className="hero-editorial-actions reveal-buttons">
                  <button
                    type="button"
                    className="hero-btn-primary zoom-hover"
                    onClick={() => setIsInterestModalOpen(true)}
                  >
                    <span>Únete a la fraternidad</span>
                    <span className="hero-btn-arrow">&rarr;</span>
                  </button>
                  <a href="#eventos" className="hero-btn-secondary zoom-hover">
                    Ver actividades
                  </a>
                </div>
              </div>

              {/* Columna Derecha: Tarjeta Gráfica Franciscana con foto comunitaria */}
              <div className="hero-editorial-right">
                <div 
                  className="hero-graphic-card"
                  style={{
                    backgroundImage: `url('/hero_jufra_background.png')`
                  }}
                >
                  {/* Overlay cinematográfico para contraste y legibilidad */}
                  <div className="hero-card-photo-overlay" />

                  {/* Insignia TAU */}
                  <div className="hero-tau-badge">
                    <span className="hero-tau-letter">T</span>
                  </div>

                  {/* Lema Franciscano */}
                  <span className="hero-paz-bien-badge">PAZ Y BIEN</span>

                  {/* Tarjeta Flotante: Nuestras celebraciones */}
                  <div className="hero-floating-event-card">
                    <div className="hero-event-card-top">
                      <span className="hero-event-label">Nuestras celebraciones</span>
                      <span className="hero-event-time">5:00 PM</span>
                    </div>
                    <h3 className="hero-event-title">Encuentro Semanal Fraterno</h3>
                    <div className="hero-event-meta">
                      <span className="hero-event-meta-item">
                        <span role="img" aria-label="calendario">📅</span> Todos los domingos
                      </span>
                      <span className="hero-event-meta-item">
                        <span role="img" aria-label="ubicación">📍</span> Parroquia de Pomalca
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Fila inferior de 4 Tarjetas de Resumen / Métricas */}
            {heroEssentialCards}
          </header>
        )}

        {/* Identidad Franciscana: Misión, Visión y Valores */}
        <section
          id="mision"
          style={{
            backgroundColor: '#ffffff',
            padding: '4.5rem 1.5rem',
          }}
        >
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ marginBottom: '2.4rem' }}>
              <span
                style={{
                  display: 'block',
                  color: '#c2410c',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  marginBottom: '0.45rem',
                  letterSpacing: '0.2px',
                }}
              >
                Identidad Franciscana
              </span>
              <h2
                style={{
                  margin: 0,
                  fontSize: 'clamp(1.85rem, 3.4vw, 2.55rem)',
                  fontWeight: 800,
                  color: '#1c140f',
                  lineHeight: 1.16,
                  letterSpacing: '-0.025em',
                }}
              >
                Misión, visión y valores
                <br />
                que guían nuestro caminar
              </h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1.5rem',
              }}
            >
              {/* Misión */}
              <div
                style={{
                  backgroundColor: '#faf7f3',
                  border: '1px solid #ede4d9',
                  borderRadius: '18px',
                  padding: '2rem 1.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#c2410c',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.35rem',
                  }}
                >
                  <Compass size={20} strokeWidth={2} />
                </div>
                <h3
                  style={{
                    margin: '0 0 0.65rem 0',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#1c140f',
                  }}
                >
                  Misión
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.92rem',
                    lineHeight: 1.62,
                    color: '#5c4d42',
                  }}
                >
                  {config.mision ||
                    'Formar jóvenes comprometidos con Cristo y el carisma de San Francisco de Asís, viviendo el Evangelio en fraternidad, servicio y amor al prójimo.'}
                </p>
              </div>

              {/* Visión (destacada oscura) */}
              <div
                style={{
                  backgroundColor: '#17100a',
                  border: '1px solid #2a1d13',
                  borderRadius: '18px',
                  padding: '2rem 1.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#f59e0b',
                    color: '#17100a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.35rem',
                  }}
                >
                  <Sun size={20} strokeWidth={2.1} />
                </div>
                <h3
                  style={{
                    margin: '0 0 0.65rem 0',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#ffffff',
                  }}
                >
                  Visión
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.92rem',
                    lineHeight: 1.62,
                    color: '#ded3c8',
                  }}
                >
                  {config.vision ||
                    'Ser una fraternidad juvenil unida y comprometida, que viva y transmita el Evangelio, promoviendo una sociedad más fraterna, solidaria y comprometida con la creación.'}
                </p>
              </div>

              {/* Valores */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e8dfd6',
                  borderRadius: '18px',
                  padding: '2rem 1.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#15803d',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.35rem',
                  }}
                >
                  <HeartHandshake size={20} strokeWidth={2} />
                </div>
                <h3
                  style={{
                    margin: '0 0 0.65rem 0',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#1c140f',
                  }}
                >
                  Valores
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.92rem',
                    lineHeight: 1.62,
                    color: '#5c4d42',
                  }}
                >
                  {config.valores
                    ? config.valores.replace(/,\s*|\s+y\s+/g, ' · ').replace(/\.+$/, '')
                    : 'Fraternidad · Fe · Servicio · Amor al prójimo · Humildad · Responsabilidad · Alegría · Respeto · Compromiso · Cuidado de la Creación'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Quote Section */}
        <section className="quote-banner-section">
          <div className="quote-banner-card">
            <p className="quote-banner-text">
              “{config.fraseInspiradora || 'Comienza haciendo lo que es necesario, después lo que es posible y de repente estarás haciendo lo imposible.'}”
            </p>
            <p className="quote-banner-author">
              — {config.autorFrase || 'San Francisco de Asís'}
            </p>
          </div>
        </section>

        {/* Sección Unificada: Historia, etapas y símbolos franciscanos */}
        <section id="historia" className="camino-unificado-section" style={{ background: '#FAF6F0', padding: '5rem 1.5rem', overflow: 'hidden' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            
            {/* Cabecera Principal con Selector de Pestañas */}
            <div className="camino-header-flex">
              <div>
                <span style={{ color: '#16a34a', fontWeight: '700', fontSize: '0.95rem', display: 'block', marginBottom: '0.4rem', letterSpacing: '0.5px' }}>
                  Nuestro Camino
                </span>
                <h2 style={{
                  fontSize: 'clamp(2rem, 3.5vw, 2.7rem)',
                  fontWeight: '800',
                  color: '#1c1917',
                  lineHeight: 1.15,
                  margin: 0,
                  letterSpacing: '-0.5px'
                }}>
                  Historia, etapas y<br />símbolos franciscanos
                </h2>
              </div>

              {/* Botones de Pestañas (Pill selector) */}
              <div className="camino-tabs-pill">
                <button
                  type="button"
                  onClick={() => setActiveCaminoTab('historia')}
                  className={`camino-tab-btn ${activeCaminoTab === 'historia' ? 'active' : ''}`}
                >
                  Nuestra Historia
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCaminoTab('etapas')}
                  className={`camino-tab-btn ${activeCaminoTab === 'etapas' ? 'active' : ''}`}
                >
                  Etapas (3)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCaminoTab('simbolos')}
                  className={`camino-tab-btn ${activeCaminoTab === 'simbolos' ? 'active' : ''}`}
                >
                  Símbolos (5)
                </button>
              </div>
            </div>

            {/* CONTENIDO SEGÚN LA PESTAÑA ACTIVA */}

            {/* PESTAÑA 1: NUESTRA HISTORIA */}
            {activeCaminoTab === 'historia' && (
              <div className="camino-grid-4 animate-fade">
                {historiaItems.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '18px',
                      padding: '2rem 1.6rem',
                      border: '1px solid #e7e5e4',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <div>
                      <span style={{
                        display: 'inline-block',
                        backgroundColor: item.badgeColor,
                        color: '#ffffff',
                        fontWeight: '700',
                        fontSize: '0.82rem',
                        padding: '4px 12px',
                        borderRadius: '6px',
                        letterSpacing: '0.5px'
                      }}>
                        {item.year}
                      </span>
                    </div>

                    <h3 style={{
                      fontSize: '1.18rem',
                      fontWeight: '800',
                      color: '#1c1917',
                      marginTop: '1.2rem',
                      marginBottom: '0.8rem',
                      lineHeight: 1.3
                    }}>
                      {item.title}
                    </h3>

                    <p style={{
                      fontSize: '0.92rem',
                      color: '#57534e',
                      lineHeight: 1.65,
                      margin: 0
                    }}>
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* PESTAÑA 2: ETAPAS DE FORMACIÓN */}
            {activeCaminoTab === 'etapas' && (
              <div className="camino-etapas-split animate-fade">
                {/* Columna Izquierda: Lista de Etapas */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {etapasItems.map((etapa, idx) => {
                    const isSelected = activeEtapaIndex === idx;
                    return (
                      <div
                        key={idx}
                        onClick={() => setActiveEtapaIndex(idx)}
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: '16px',
                          padding: '1.4rem 1.6rem',
                          border: isSelected ? '1.5px solid #1c1917' : '1px solid #e7e5e4',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          boxShadow: isSelected ? '0 6px 20px rgba(0,0,0,0.04)' : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '1.1rem'
                        }}
                      >
                        <div style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '8px',
                          backgroundColor: isSelected ? '#16a34a' : '#f5f5f4',
                          color: isSelected ? '#ffffff' : '#57534e',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '0.92rem',
                          flexShrink: 0,
                          transition: 'all 0.2s ease'
                        }}>
                          {etapa.numero}
                        </div>

                        <span style={{ fontSize: '1.45rem', flexShrink: 0 }}>
                          {etapa.symbol}
                        </span>

                        <div style={{ flex: 1, overflow: 'hidden' }}>
                          <h4 style={{
                            margin: '0 0 0.25rem 0',
                            fontWeight: '700',
                            fontSize: '1.05rem',
                            color: '#1c1917'
                          }}>
                            {etapa.title}
                          </h4>
                          <p style={{
                            margin: 0,
                            fontSize: '0.85rem',
                            color: '#78716c',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {etapa.shortDesc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Columna Derecha: Tarjeta de Detalle de la Etapa Seleccionada */}
                <div style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '20px',
                  padding: '2.5rem',
                  border: '1px solid #e7e5e4',
                  boxShadow: '0 6px 25px rgba(0,0,0,0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{
                      color: '#16a34a',
                      fontWeight: '800',
                      fontSize: '0.82rem',
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      display: 'block'
                    }}>
                      ETAPA {etapasItems[activeEtapaIndex].numero}
                    </span>
                    <span style={{
                      fontSize: '2rem',
                      lineHeight: 1,
                      padding: '4px 10px',
                      backgroundColor: '#f5f5f4',
                      borderRadius: '10px'
                    }}>
                      {etapasItems[activeEtapaIndex].symbol}
                    </span>
                  </div>

                  <h3 style={{
                    fontSize: '1.85rem',
                    fontWeight: '800',
                    color: '#1c1917',
                    margin: '0 0 1rem 0'
                  }}>
                    {etapasItems[activeEtapaIndex].title}
                  </h3>

                  <p style={{
                    fontSize: '0.96rem',
                    color: '#57534e',
                    lineHeight: 1.65,
                    marginBottom: '1.75rem'
                  }}>
                    {etapasItems[activeEtapaIndex].fullDesc}
                  </p>

                  <div style={{ height: '1px', backgroundColor: '#f0ece7', marginBottom: '1.75rem' }} />

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {etapasItems[activeEtapaIndex].checkpoints.map((cp, cIdx) => (
                      <div key={cIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                        <div style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '6px',
                          backgroundColor: '#16a34a',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          flexShrink: 0
                        }}>
                          ✓
                        </div>
                        <span style={{ fontSize: '0.92rem', color: '#44403c', fontWeight: '500' }}>
                          {cp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PESTAÑA 3: SÍMBOLOS FRANCISCANOS CON IMÁGENES REALES */}
            {activeCaminoTab === 'simbolos' && (
              <div className="camino-grid-5 animate-fade">
                {simbolosItems.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '18px',
                      padding: '1.25rem',
                      border: '1px solid #e7e5e4',
                      boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      height: '100%',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {/* Fotografía Real del Símbolo */}
                    <div style={{
                      width: '100%',
                      height: '140px',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      marginBottom: '1.1rem',
                      backgroundColor: '#f5f5f4',
                      border: '1px solid #ebe8e5',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                    }}>
                      <img
                        src={item.image}
                        alt={item.title}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block'
                        }}
                      />
                    </div>

                    <h3 style={{
                      fontSize: '1.15rem',
                      fontWeight: '800',
                      color: '#1c1917',
                      margin: '0 0 0.6rem 0',
                      lineHeight: 1.3
                    }}>
                      {item.title}
                    </h3>

                    <p style={{
                      fontSize: '0.88rem',
                      color: '#57534e',
                      lineHeight: 1.6,
                      margin: 0
                    }}>
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

          </div>
        </section>

        
        {/* Sección Quiénes Somos */}
        <QuienesSomosPublicSection miembros={miembros} />

        {/* Sección Nuestras Celebraciones */}
        <section id="celebraciones" className="section-padding" style={{ background: '#FAF6F0', paddingTop: '3.2rem', paddingBottom: '3.2rem' }}>
          <div style={{ maxWidth: '1220px', margin: '0 auto', padding: '0 1rem' }}>
            <div className="celebraciones-banner-card">
              {/* Columna Izquierda: Propósito */}
              <div>
                <div style={{ color: '#c2410c', fontSize: '0.84rem', fontWeight: '700', marginBottom: '0.55rem' }}>
                  Vida Fraterna · Nuestras Celebraciones
                </div>
                <h2 style={{ color: '#1c140f', fontSize: 'clamp(1.6rem, 2.8vw, 2.2rem)', fontWeight: '800', lineHeight: 1.16, letterSpacing: '-0.02em', margin: '0 0 1rem 0' }}>
                  Un espacio de fraternidad, oración y servicio
                </h2>
                <p style={{ color: '#57534e', fontSize: '0.96rem', lineHeight: 1.65, margin: 0 }}>
                  Nos reunimos semana a semana porque sentimos el llamado profundo de Dios a vivir el Santo Evangelio a ejemplo de San Francisco de Asís. Nuestros encuentros están diseñados para crecer humana y espiritualmente, compartiendo momentos de formación, Eucaristía y proyección social.
                </p>
              </div>

              {/* Columna Derecha: Horario, Lugar y CTA */}
              <div className="celebraciones-info-box">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: '2px', flexShrink: 0 }}>
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <div>
                    <h4 style={{ color: '#1c140f', fontSize: '0.88rem', fontWeight: '700', margin: 0 }}>
                      ¿Cuándo nos reunimos?
                    </h4>
                    <p style={{ color: '#78716c', margin: '2px 0 0 0', fontSize: '0.82rem' }}>
                      Todos los domingos a partir de las 5:00 PM
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1.25rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: '2px', flexShrink: 0 }}>
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <div>
                    <h4 style={{ color: '#1c140f', fontSize: '0.88rem', fontWeight: '700', margin: 0 }}>
                      ¿Dónde nos encontramos?
                    </h4>
                    <p style={{ color: '#78716c', margin: '2px 0 0 0', fontSize: '0.82rem' }}>
                      En los salones de la Parroquia de Pomalca
                    </p>
                  </div>
                </div>

                <Link to="/celebraciones" className="celebraciones-cta-btn">
                  Ver más celebraciones
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 17 17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Sección Galería Interactiva */}
        <GaleriaPublicSection
          galleryItems={galleryItems}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
        />

        {/* Sección Redes Sociales */}
        <RedesPublicSection
          activeSocialTab={activeSocialTab}
          setActiveSocialTab={setActiveSocialTab}
          socialPosts={socialPosts}
        />

        {/* Sección JUFRA en el Perú (Mapa & Directorio Nacional) */}
        <section id="nacional" className="jufra-peru-section">
          <div className="nacional-dark-header">
            <div className="nacional-dark-header-inner">
              <div>
                <div className="nacional-dark-kicker">
                  Directorio Nacional · JUFRA en el Perú
                </div>
                <h2 className="nacional-dark-title">
                  Encuentra la fraternidad más cercana a ti
                </h2>
              </div>

              <div className="nacional-header-actions">
                <a
                  href="https://youfra.net/es/inicio/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nacional-btn-mundo"
                >
                  <Globe size={16} strokeWidth={2} color="#c2410c" />
                  <span>JUFRA en el Mundo</span>
                </a>
                <Link to="/jufra-peru" className="nacional-btn-peru">
                  <span>JUFRA Perú</span>
                  <ArrowUpRight size={16} strokeWidth={2.3} />
                </Link>
              </div>
            </div>
          </div>

          <div className="nacional-body-wrap">
            <div className="jufra-peru-panel">
              <div className="jufra-peru-container">
                {/* Columna Izquierda: Mapa Interactivo SVG (Conservado) */}
                <div className="map-column">
                  <div className="map-header-hint">
                    <MapPin size={15} strokeWidth={2.2} color="#f59e0b" />
                    <span>Haz clic en un departamento resaltado para filtrar</span>
                  </div>

                  <div className="peru-svg-wrapper">
                    <svg viewBox="0 0 800 1168" className="peru-svg" preserveAspectRatio="xMidYMid meet">
                      <g>
                        {DEPARTAMENTOS_MAPA.map(dep => {
                          const count = fraternidades.filter(f => normalizeString(f.departamento) === normalizeString(dep.id)).length;
                          const hasFrats = count > 0;
                          const isSelected = normalizeString(selectedDepto) === normalizeString(dep.id);
                          const isLocalBase = normalizeString(dep.id) === 'lambayeque';

                          return (
                            <path
                              key={dep.id}
                              d={dep.path}
                              className={`depto-path ${hasFrats ? 'has-frats' : ''} ${isLocalBase ? 'is-local-base' : ''} ${isSelected ? 'active-selected' : ''}`}
                              onMouseEnter={() => setHoveredDepto({ name: dep.name, count })}
                              onMouseLeave={() => setHoveredDepto(null)}
                              onClick={() => {
                                if (hasFrats) {
                                  setSelectedDepto(normalizeString(selectedDepto) === normalizeString(dep.id) ? 'todos' : dep.id);
                                }
                              }}
                            />
                          );
                        })}
                      </g>
                    </svg>

                    {/* Floating Map Tooltip */}
                    {hoveredDepto && (
                      <div className="map-tooltip">
                        <h4>{hoveredDepto.name}</h4>
                        <p>{hoveredDepto.count > 0 ? `${hoveredDepto.count} ${hoveredDepto.count === 1 ? 'fraternidad' : 'fraternidades'} activa(s)` : 'Sin fraternidades registradas'}</p>
                      </div>
                    )}
                  </div>

                  <div className="map-legend-footer">
                    <div>
                      <span>{activeDeptos.length} departamentos con presencia JUFRA · Sede local en Lambayeque</span>
                    </div>
                    <div className="map-legend-dots">
                      <span className="map-legend-dot-item">
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#b9380c', display: 'inline-block' }} />
                        Pomalca
                      </span>
                      <span className="map-legend-dot-item">
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#d48342', display: 'inline-block' }} />
                        Presencia JUFRA
                      </span>
                    </div>
                  </div>
                </div>

                {/* Columna Derecha: Controles y Tarjetas de Directorio */}
                <div className="directory-column">
                  <div className="directory-controls">
                    {/* 1. Barra de Búsqueda */}
                    <div className="search-frat-wrapper">
                      <span className="search-frat-icon">
                        <Search size={15} strokeWidth={2} />
                      </span>
                      <input
                        type="text"
                        className="search-frat-input"
                        placeholder="Buscar fraternidad, parroquia o ciudad..."
                        value={searchFrat}
                        onChange={(e) => setSearchFrat(e.target.value)}
                      />
                    </div>

                    {/* 2. Selectores de Filtros en una Fila (Región y Departamento) */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <select
                        id="mobile-region-select"
                        aria-label="Filtrar por región JUFRA"
                        className="depto-dropdown-select"
                        value={selectedZona}
                        onChange={(e) => setSelectedZona(e.target.value)}
                      >
                        <option value="todas">Todas las regiones</option>
                        <option value="norte">Región Norte</option>
                        <option value="centro">Región Centro</option>
                        <option value="lima_callao_sur_medio">Región L.C. y Sur Medio</option>
                        <option value="sur_altiplano">Región Sur Altiplano</option>
                      </select>

                      <select
                        id="mobile-depto-select"
                        aria-label="Filtrar por departamento"
                        className="depto-dropdown-select"
                        value={selectedDepto}
                        onChange={(e) => setSelectedDepto(e.target.value)}
                      >
                        <option value="todos">Todos los departamentos</option>
                        {activeDeptos.map(dep => (
                          <option key={dep} value={dep}>{dep}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Barra de estado de filtros activos */}
                  {(selectedDepto !== 'todos' || selectedZona !== 'todas' || searchFrat.trim()) && (
                    <div className="filter-status-bar">
                      <div>
                        Filtros activos: {selectedZona !== 'todas' && (
                          <span>
                            Región {
                              selectedZona === 'lima_callao_sur_medio' ? 'Lima, Callao y Sur Medio' :
                              selectedZona === 'sur_altiplano' ? 'Sur Altiplano' :
                              selectedZona === 'norte' ? 'Norte' :
                              selectedZona === 'centro' ? 'Centro' :
                              selectedZona
                            } •{' '}
                          </span>
                        )}
                        {selectedDepto !== 'todos' && <span>{selectedDepto} • </span>}
                        {searchFrat.trim() && <span>Búsqueda: "{searchFrat}" • </span>}
                        <span style={{ opacity: 0.85 }}>({filteredFraternidades.length} encontradas)</span>
                      </div>
                      <button className="btn-reset-filters" onClick={() => { setSelectedDepto('todos'); setSelectedZona('todas'); setSearchFrat(''); }}>
                        Restablecer
                      </button>
                    </div>
                  )}

                  {/* Listado de Tarjetas */}
                  {loadingFrat ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: '#78716c' }}>
                      <div className="spinner" style={{ marginBottom: '1rem' }}></div>
                      <p style={{ margin: 0 }}>Cargando fraternidades nacionales...</p>
                    </div>
                  ) : filteredFraternidades.length === 0 ? (
                    <div className="directory-empty-state">
                      <span>🕊️</span>
                      <h4>Paz y Bien</h4>
                      <p>No se encontraron fraternidades registradas con los filtros seleccionados.</p>
                      <button
                        className="btn btn-primary mt-4"
                        onClick={() => { setSelectedDepto('todos'); setSelectedZona('todas'); setSearchFrat(''); }}
                        style={{ fontSize: '0.85rem', padding: '0.5rem 1.5rem' }}
                      >
                        Ver todas las fraternidades
                      </button>
                    </div>
                  ) : (
                    <div className="cards-scroll-container">
                      {filteredFraternidades.map(frat => {
                        const isPomalcaCard = String(frat.nombre || '').toUpperCase().includes('POMALCA');
                        const zonaText =
                          frat.zona === 'lima_callao_sur_medio' ? 'Zona Lima, Callao y S.M.' :
                          frat.zona === 'sur_altiplano' ? 'Zona Sur Altiplano' :
                          frat.zona === 'norte' ? 'Zona Norte' :
                          frat.zona === 'centro' ? 'Zona Centro' :
                          frat.zona || '';

                        return (
                          <div
                            key={frat._id}
                            className={`frat-card-premium ${isPomalcaCard ? 'is-local-highlight' : ''}`}
                          >
                            <div>
                              <div className="frat-card-meta-line">
                                <span className="frat-card-meta-depto">{frat.departamento}</span>
                                {zonaText && <span className="frat-card-meta-zona">· {zonaText}</span>}
                              </div>
                              <h3 className="frat-card-title">{frat.nombre}</h3>
                              {(frat.parroquia || frat.contacto || frat.telefono) && (
                                <div className="frat-card-location">
                                  <MapPin size={13} strokeWidth={2} color="#ea580c" style={{ marginTop: '2px', flexShrink: 0 }} />
                                  <span>{frat.parroquia || frat.contacto || frat.telefono}</span>
                                </div>
                              )}
                            </div>

                            {(isPomalcaCard || frat.enlaceSocial || frat.telefono) && (
                              <div className="frat-card-actions">
                                {isPomalcaCard ? (
                                  <a href="#contacto" className="frat-card-text-link">
                                    <span>Ir a contacto</span>
                                    <ExternalLink size={12} strokeWidth={2.2} />
                                  </a>
                                ) : (
                                  <>
                                    {frat.enlaceSocial && (
                                      <a
                                        href={frat.enlaceSocial}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="frat-card-text-link"
                                      >
                                        <span>Red social</span>
                                        <ExternalLink size={12} strokeWidth={2.2} />
                                      </a>
                                    )}
                                    {frat.telefono && (
                                      <a
                                        href={getWhatsAppLink(frat.telefono, frat.nombre)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="frat-card-text-link"
                                        style={{ color: '#15803d' }}
                                      >
                                        <span>WhatsApp</span>
                                        <ExternalLink size={12} strokeWidth={2.2} />
                                      </a>
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Pie del directorio */}
                  <div className="nacional-directory-footer">
                    <span className="nacional-directory-count">
                      Mostrando {filteredFraternidades.length} de {fraternidades.length} fraternidades
                    </span>
                    <Link to="/jufra-peru" className="nacional-directory-all-link">
                      <span>Ver directorio completo de las {fraternidades.length} fraternidades en JUFRA Perú</span>
                      <ArrowUpRight size={14} strokeWidth={2.2} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Familia Franciscana Section */}
        <FamiliaFranciscanaPublicSection config={config} />

        {/* Próximos Eventos Section */}
        <section id="eventos" className="events-section">
          <div className="events-section-header">
            <span className="events-section-eyebrow">Agenda</span>
            <h2 className="events-section-title">Próximos Encuentros</h2>
            <p className="events-section-subtitle">
              Espacios de alegría, formación y fe para toda la juventud.
            </p>
          </div>
          <div className="events-agenda-grid">
            {eventos.length > 0 ? (
              eventos.map(event => {
                const { day, month } = formatDate(event.fecha);
                return (
                  <div key={event._id} className="event-agenda-card">
                    <div className="event-agenda-date">
                      <span className="event-agenda-day">{day}</span>
                      <span className="event-agenda-month">{month}</span>
                    </div>
                    <div className="event-agenda-body">
                      <span className="event-agenda-type">{event.tipo || 'Encuentro'}</span>
                      <h4 className="event-agenda-title" title={event.titulo}>{event.titulo}</h4>
                      <p className="event-agenda-location">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                          <circle cx="12" cy="10" r="3"/>
                        </svg>
                        <span>{event.lugar || 'Fraternidad Pomalca'}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEvento(event)}
                      className="event-agenda-btn"
                    >
                      Ver detalles
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="events-agenda-empty">
                <p style={{ color: '#6b5e54', fontSize: '1.05rem', margin: 0 }}>
                  Pronto anunciaremos nuestras próximas actividades.
                </p>
                <p style={{ fontSize: '0.88rem', color: '#c2410c', marginTop: '0.45rem', marginBottom: 0, fontWeight: 700 }}>
                  ¡Mantente conectado!
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Sección Ubicación / Mapa */}
        <section id="ubicacion" className="ubicacion-section">
          <h2 className="ubicacion-title">Encuéntranos</h2>
          <p className="ubicacion-subtitle">
            Te esperamos en nuestra fraternidad en Pomalca. ¡Ven a compartir con nosotros!
          </p>
          <div className="map-container">
            <iframe
              title="Mapa de ubicación JUFRA Pomalca"
              src={`https://www.google.com/maps?q=${encodeURIComponent(config.mapQuery || 'Parroquia María del Perpetuo Socorro, Pomalca')}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
              width="100%"
              height="420"
              style={{ border: 0, display: 'block' }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
          <div style={{ marginTop: '1.85rem' }}>
            <a
              href={`https://www.google.com/maps/search/${encodeURIComponent(config.mapQuery || 'Parroquia María del Perpetuo Socorro, Pomalca')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ubicacion-btn-maps"
            >
              <MapPin size={15} strokeWidth={2.2} color="#8b4513" />
              <span>Abrir en Google Maps</span>
            </a>
          </div>
        </section>

        {/* Sección Encuéntranos · Contacto (Imágenes 2 y 3) */}
        <section id="contacto" className="modern-contacto-section">
          <div className="modern-contacto-container">
            <div className="modern-contacto-grid">
              
              {/* Columna Izquierda: Información de Encuentro */}
              <div>
                <span style={{
                  color: '#c2410c',
                  fontWeight: '700',
                  fontSize: '0.9rem',
                  letterSpacing: '0.5px',
                  display: 'block',
                  marginBottom: '0.5rem'
                }}>
                  Encuéntranos · Contacto
                </span>

                <h2 style={{
                  fontSize: '2.3rem',
                  fontWeight: '800',
                  color: '#1c1917',
                  margin: '0 0 1rem 0',
                  lineHeight: '1.2'
                }}>
                  Te esperamos en nuestra fraternidad en Pomalca
                </h2>

                <p style={{
                  color: '#57534e',
                  fontSize: '1rem',
                  lineHeight: '1.65',
                  marginBottom: '2.5rem'
                }}>
                  Ven a compartir con nosotros cada domingo. Escríbenos por WhatsApp o acércate a los salones de nuestra parroquia.
                </p>

                {/* Item 1: Ubicación */}
                <div className="contacto-info-item">
                  <div className="contacto-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 0.25rem 0', fontWeight: '700', fontSize: '0.96rem', color: '#1c1917' }}>
                      Parroquia María del Perpetuo Socorro – Diócesis de Chiclayo
                    </h4>
                    <p style={{ margin: '0 0 0.4rem 0', fontSize: '0.88rem', color: '#78716c' }}>
                      Calle Apolinario Salcedo s/n, Pomalca 14006, Perú
                    </p>
                    <a
                      href="https://www.google.com/maps/search/?api=1&query=Parroquia+Mar%C3%ADa+del+Perpetuo+Socorro+Pomalca"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#c2410c', fontSize: '0.84rem', fontWeight: '600', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                    >
                      Abrir en Google Maps ↗
                    </a>
                  </div>
                </div>

                {/* Item 2: Horario */}
                <div className="contacto-info-item">
                  <div className="contacto-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 0.25rem 0', fontWeight: '700', fontSize: '0.96rem', color: '#1c1917' }}>
                      Horario fraterno
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#78716c' }}>
                      Todos los domingos a partir de las 5:00 PM
                    </p>
                  </div>
                </div>

                {/* Item 3: Contacto Directo */}
                <div className="contacto-info-item">
                  <div className="contacto-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="20" height="16" x="2" y="4" rx="2" />
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 0.25rem 0', fontWeight: '700', fontSize: '0.96rem', color: '#1c1917' }}>
                      Contacto directo
                    </h4>
                    <p style={{ margin: '0 0 0.2rem 0', fontSize: '0.88rem', color: '#78716c' }}>
                      {config.emailContacto || 'jufrapomalca@gmail.com'}
                    </p>
                    <p style={{ margin: 0, fontSize: '0.88rem', color: '#78716c' }}>
                      {config.telefonoContacto || '+51 982 225 200'}
                    </p>
                  </div>
                </div>

                {/* Botón WhatsApp */}
                <a
                  href={`https://wa.me/51982225200?text=${encodeURIComponent('¡Paz y Bien! Me gustaría recibir información para unirme a la Fraternidad JUFRA Pomalca.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.85rem 1.6rem',
                    borderRadius: '12px',
                    backgroundColor: '#16a34a',
                    color: '#ffffff',
                    fontWeight: '700',
                    fontSize: '0.95rem',
                    textDecoration: 'none',
                    marginTop: '1rem',
                    boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  💬 Escribir por WhatsApp
                </a>
              </div>

              {/* Columna Derecha: Tarjeta de Registro Fraterno */}
              <div className="contacto-form-card">
                {!contactoSuccess ? (
                  <form onSubmit={handleContactoSubmit}>
                    <h3 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#1c1917', margin: '0 0 0.4rem 0' }}>
                      Únete a nuestra fraternidad
                    </h3>
                    <p style={{ color: '#78716c', fontSize: '0.92rem', margin: '0 0 1.4rem 0' }}>
                      Déjanos tus datos y te daremos la bienvenida este domingo a las 5:00 PM.
                    </p>

                    {contactoError && (
                      <div className="error-message" style={{ marginBottom: '1rem', borderRadius: '10px' }}>
                        {contactoError}
                      </div>
                    )}

                    <JoinFormFields
                      data={contactoForm}
                      onChange={setContactoForm}
                      textareaMinHeight="95px"
                    />

                    <button
                      type="submit"
                      disabled={contactoSubmitting}
                      className="contacto-submit-btn"
                    >
                      {contactoSubmitting ? 'Enviando...' : (
                        <>
                          Enviar solicitud de bienvenida
                          <SendArrowIcon size={18} />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  /* Estado de Éxito Fraterno */
                  <div style={{ textAlign: 'center', padding: '3rem 1.5rem', minHeight: '360px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      backgroundColor: '#dcfce7',
                      color: '#16a34a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '1.4rem'
                    }}>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>

                    <h3 style={{ fontSize: '1.6rem', fontWeight: '800', color: '#1c1917', margin: '0 0 0.8rem 0' }}>
                      Paz y Bien, {contactoSubmittedName}
                    </h3>

                    <p style={{ color: '#57534e', fontSize: '0.96rem', lineHeight: '1.65', maxWidth: '440px', margin: '0 auto 2rem auto' }}>
                      Recibimos tus datos correctamente. Nuestro equipo de acogida de JUFRA Pomalca se pondrá en contacto contigo al <strong>{contactoForm.telefono}</strong> antes del próximo domingo.
                    </p>

                    <button
                      type="button"
                      onClick={handleResetContacto}
                      style={{
                        backgroundColor: '#f5f5f4',
                        border: '1px solid #e7e5e4',
                        borderRadius: '10px',
                        padding: '0.65rem 1.4rem',
                        color: '#1c1917',
                        fontWeight: '600',
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      Enviar otro mensaje
                    </button>
                  </div>
                )}
              </div>

            </div>
          </div>
        </section>

        
        {/* Footer Moderno y Minimalista (Imágenes 2 y 3) */}
        <footer className="modern-footer">
          <div className="modern-footer-container">
            
            {/* Fila Superior: Marca y Enlaces de Redes */}
            <div className="modern-footer-top">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                  <img 
                    src="/logo_jufra.png" 
                    alt="Logo JUFRA Pomalca" 
                    style={{ 
                      width: '34px', 
                      height: '34px', 
                      objectFit: 'contain',
                      display: 'block'
                    }} 
                  />
                  <span style={{ fontWeight: '800', fontSize: '1.15rem', color: '#1c1917' }}>JUFRA Pomalca</span>
                </div>
                <p style={{ color: '#78716c', fontSize: '0.9rem', margin: 0, maxWidth: '520px', lineHeight: 1.5 }}>
                  Comunidad de jóvenes que buscan vivir el Evangelio al estilo de San Francisco de Asís.
                </p>
              </div>

              <div className="modern-footer-social-links">
                <a href={config.facebookUrl || "https://facebook.com/jufrapomalca"} target="_blank" rel="noopener noreferrer">Facebook</a>
                <a href={config.instagramUrl || "https://instagram.com/jufra.pomalca"} target="_blank" rel="noopener noreferrer">Instagram</a>
                <a href={config.whatsappUrl || "https://wa.me/51982225200"} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a href={config.tiktokUrl || "https://tiktok.com/@jufra.pomalca"} target="_blank" rel="noopener noreferrer">TikTok</a>
                <a href={config.youtubeUrl || "https://youtube.com/@jufrapomalca"} target="_blank" rel="noopener noreferrer">YouTube</a>
              </div>
            </div>

            {/* Fila Inferior: Copyright y Accesos */}
            <div className="modern-footer-bottom">
              <p style={{ color: '#78716c', fontSize: '0.86rem', margin: 0 }}>
                &copy; {new Date().getFullYear()} Juventud Franciscana - Pomalca. Sembrando Paz y Bien.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap' }}>
                <Link to="/admin" className="footer-pill-btn footer-pill-admin">
                  🔒 Acceso interno
                </Link>
                <button
                  type="button"
                  onClick={() => setIsAppModalOpen(true)}
                  className="footer-pill-btn footer-pill-app"
                  title={config.appVersion ? `Descargar APK JUFRA Pomalca (${config.appVersion})` : "Descargar APK JUFRA Pomalca"}
                >
                  <Smartphone size={15} strokeWidth={2.2} />
                  <span>App móvil {config.appVersion ? `(${config.appVersion})` : ''}</span>
                </button>
              </div>
            </div>

          </div>
        </footer>
      </div>

      {/* Modal de Interés */}
      {isInterestModalOpen && (
        <div className="modal-overlay modal-overlay-blur join-modal-overlay" onClick={() => setIsInterestModalOpen(false)}>
          <div className="modal-content modal-elastic join-modal-card" onClick={e => e.stopPropagation()}>
            {/* Columna Izquierda Oscura */}
            <div className="join-modal-left">
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#f59e0b', fontSize: '0.78rem', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '1rem' }}>
                  <span style={{ fontSize: '1rem', fontWeight: '900' }}>T</span>
                  <span>JUFRA POMALCA</span>
                </div>
                <h2 style={{ color: '#ffffff', fontSize: '1.75rem', fontWeight: '800', lineHeight: 1.18, margin: '0 0 0.85rem 0' }}>
                  Camina con nosotros en fraternidad
                </h2>
                <p style={{ color: '#cfc3b8', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
                  Déjanos tus datos y nuestro equipo de acogida se pondrá en contacto contigo para invitarte a nuestra próxima jornada fraterna.
                </p>
              </div>

              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.12)', paddingTop: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: '2px', flexShrink: 0 }}>
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#ffffff' }}>Todos los domingos · 5:00 PM</div>
                    <div style={{ fontSize: '0.75rem', color: '#a89a8e', marginTop: '1px' }}>Formación, oración y compartir fraterno</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: '2px', flexShrink: 0 }}>
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#ffffff' }}>Parroquia de Pomalca</div>
                    <div style={{ fontSize: '0.75rem', color: '#a89a8e', marginTop: '1px' }}>Salones parroquiales · Diócesis de Chiclayo</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: '2px', flexShrink: 0 }}>
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#ffffff' }}>Contacto directo por WhatsApp</div>
                    <div style={{ fontSize: '0.75rem', color: '#a89a8e', marginTop: '1px' }}>Te respondemos antes del próximo encuentro</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Columna Derecha Formulario */}
            <div className="join-modal-right">
              {submitSuccess ? (
                <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
                  <div style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '50%',
                    backgroundColor: '#dcfce7',
                    color: '#16a34a',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '1.2rem'
                  }}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h2 style={{ color: '#1c1917', margin: '0 0 0.5rem 0', fontSize: '1.55rem', fontWeight: '800' }}>¡Paz y Bien!</h2>
                  <p style={{ color: '#44403c', fontWeight: '600', margin: '0 0 0.5rem 0', fontSize: '1rem' }}>
                    ¡Registro recibido, {interestData.nombre}!
                  </p>
                  <p style={{ color: '#78716c', fontSize: '0.9rem', marginBottom: '1.8rem', lineHeight: 1.55 }}>
                    Un hermano de nuestra fraternidad se comunicará contigo al <strong>{interestData.telefono}</strong> para invitarte a nuestra próxima jornada fraterna.
                  </p>
                  <button
                    type="button"
                    className="contacto-submit-btn"
                    style={{ marginTop: 0, width: '100%', justifyContent: 'center' }}
                    onClick={() => {
                      setIsInterestModalOpen(false);
                      setSubmitSuccess(false);
                      setInterestData({ nombre: '', edad: '', telefono: '', mensaje: '' });
                    }}
                  >
                    Entendido
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.35rem' }}>
                    <div>
                      <h2 style={{ color: '#1c1917', margin: '0 0 0.25rem 0', fontSize: '1.45rem', fontWeight: '800' }}>
                        Únete a JUFRA
                      </h2>
                      <p style={{ color: '#78716c', fontSize: '0.86rem', margin: 0 }}>
                        Completa tus datos para recibir nuestra invitación.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="join-modal-close"
                      aria-label="Cerrar"
                      onClick={() => setIsInterestModalOpen(false)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>

                  {errorMessage && (
                    <div className="error-message" style={{ marginBottom: '1rem', borderRadius: '10px' }}>
                      {errorMessage}
                    </div>
                  )}

                  <form onSubmit={handleInterestSubmit}>
                    <JoinFormFields
                      data={interestData}
                      onChange={setInterestData}
                      textareaMinHeight="90px"
                      compact
                    />

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="join-modal-cancel-btn"
                        onClick={() => setIsInterestModalOpen(false)}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="contacto-submit-btn"
                        disabled={isSubmitting}
                        style={{ marginTop: 0, padding: '0.78rem 1.4rem', fontSize: '0.9rem' }}
                      >
                        {isSubmitting ? 'Enviando...' : (
                          <>
                            Enviar solicitud
                            <SendArrowIcon size={16} />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedEvento && (
        <div className="event-detail-overlay" onClick={() => setSelectedEvento(null)}>
          <div className="event-detail-modal animate-fade" onClick={e => e.stopPropagation()}>
            {selectedEvento.imagenUrl && (
              <div className="event-detail-banner">
                <SafeImage src={getImageUrl(selectedEvento.imagenUrl)} alt={selectedEvento.titulo} />
              </div>
            )}

            <div className="event-detail-body">
              <div className="event-detail-header">
                <span className="event-detail-type">{selectedEvento.tipo || 'Encuentro'}</span>
                <button
                  type="button"
                  onClick={() => setSelectedEvento(null)}
                  className="event-detail-x-btn"
                  aria-label="Cerrar detalles"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              <h3 className="event-detail-title">{selectedEvento.titulo}</h3>

              {selectedEvento.descripcion && (
                <p className="event-detail-desc">{selectedEvento.descripcion}</p>
              )}

              <div className="event-detail-meta-box">
                <div className="event-detail-meta-row">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  <span>{formatFullEventDate(selectedEvento.fecha)}</span>
                </div>
                <div className="event-detail-meta-row">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  <span>{selectedEvento.hora || 'Por confirmar'}</span>
                </div>
                <div className="event-detail-meta-row">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                  <span>{selectedEvento.lugar || 'Fraternidad Pomalca'}</span>
                </div>
              </div>

              <div className="event-detail-actions">
                <a
                  href={
                    selectedEvento.latitud && selectedEvento.longitud
                      ? `https://www.google.com/maps?q=${selectedEvento.latitud},${selectedEvento.longitud}`
                      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedEvento.lugar || 'Parroquia María del Perpetuo Socorro, Pomalca')}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="event-detail-maps-btn"
                >
                  <span>Cómo llegar</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                    <polyline points="15 3 21 3 21 9"/>
                    <line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedEvento(null)}
                  className="event-detail-close-btn"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Promo Modal */}
      {showPromoModal && (
        <div className="promo-modal-overlay" onClick={() => setShowPromoModal(false)}>
          <div className="promo-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="promo-close-btn" onClick={() => setShowPromoModal(false)}>×</button>
            {config.promoImagenUrl && (
              <img src={getImageUrl(config.promoImagenUrl)} alt="Promo" className="promo-image" />
            )}
            <h2 className="promo-title">{config.promoTitulo}</h2>
            <p className="promo-desc">{config.promoDescripcion}</p>
            {config.promoBotonTexto && (
              <div className="promo-actions">
                <Link 
                  to={config.promoBotonLink && config.promoBotonLink !== '#' ? config.promoBotonLink : '#celebraciones'} 
                  className="btn btn-primary" 
                  style={{ width: '100%', borderRadius: '15px', display: 'inline-block', textAlign: 'center' }}
                  onClick={(e) => {
                    const link = config.promoBotonLink && config.promoBotonLink !== '#' ? config.promoBotonLink : '#celebraciones';
                    if (link.startsWith('#')) {
                      e.preventDefault();
                      setShowPromoModal(false);
                      setTimeout(() => {
                        const targetId = link.substring(1);
                        const section = document.getElementById(targetId);
                        if (section) {
                          const y = section.getBoundingClientRect().top + window.pageYOffset - 80; // -80px para el menú de navegación
                          window.scrollTo({ top: y, behavior: 'smooth' });
                        }
                      }, 150);
                    } else {
                      setShowPromoModal(false);
                    }
                  }}
                >
                  {config.promoBotonTexto}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
      <HeroQuickModal
        slide={quickModalSlide}
        onClose={() => setQuickModalSlide(null)}
        onCta={() => setIsInterestModalOpen(true)}
      />

      {/* Modal de Descarga de App Móvil (Android APK + QR) */}
      {isAppModalOpen && (() => {
        const apkDownloadUrl = config.appApkUrl || 'https://github.com/danielherrera99/jufra-mobile/releases/latest/download/Jufra-Pomalca.apk';
        const rawVer = String(config.appVersion || '').trim();
        const apkVersionText = rawVer ? (rawVer.toLowerCase().startsWith('v') ? rawVer : `v${rawVer}`) : '';
        const apkQrSrc = appApkMeta.qrDataUrl || `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(apkDownloadUrl)}`;
        const metaParts = ['Android'];
        if (apkVersionText) metaParts.push(apkVersionText);
        if (appApkMeta.sizeMb) metaParts.push(`~${appApkMeta.sizeMb} MB`);
        metaParts.push('Descarga directa');

        return (
          <div className="modal-overlay modal-overlay-blur app-modal-overlay" onClick={() => setIsAppModalOpen(false)}>
            <div className="app-modal-card modal-elastic" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="app-modal-title">
              <div className="app-modal-header">
                <div className="app-modal-brand">
                  <div className="app-modal-logo-box">
                    <img src="/logo_jufra.png" alt="Logo JUFRA Pomalca" />
                  </div>
                  <div>
                    <h3 id="app-modal-title" className="app-modal-title">App Móvil JUFRA Pomalca</h3>
                    <p className="app-modal-meta">{metaParts.join(' · ')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="app-modal-close"
                  onClick={() => setIsAppModalOpen(false)}
                  aria-label="Cerrar modal"
                >
                  <X size={18} strokeWidth={2.2} />
                </button>
              </div>

              <div className="app-modal-qr-box">
                <div className="app-modal-qr-frame">
                  <img src={apkQrSrc} alt="Código QR descarga APK JUFRA Pomalca" />
                </div>
                <div className="app-modal-qr-copy">
                  <strong>¿Estás en computadora?</strong>
                  <p>
                    Escanea este código QR con la cámara de tu Android para iniciar la descarga directa en tu celular.
                  </p>
                </div>
              </div>

              <div className="app-modal-steps">
                <h4>Cómo instalar en Android (3 pasos):</h4>
                <ol>
                  <li>Pulsa <strong>Descargar APK directo</strong> (descarga oficial directa, sin pantallas de espera).</li>
                  <li>Al abrir el archivo, permite instalar apps desde tu navegador si Android lo solicita.</li>
                  <li>Instala <strong>Jufra-Pomalca.apk</strong> e ingresa con tu cuenta fraterna.</li>
                </ol>
              </div>

              <a
                href={apkDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                download="Jufra-Pomalca.apk"
                className="app-modal-download-btn"
              >
                <Download size={18} strokeWidth={2.3} />
                <span>Descargar APK directo{apkVersionText ? ` (${apkVersionText})` : ''}</span>
              </a>

              <p className="app-modal-ios-note">
                ¿Usas iPhone? Abre este portal en Safari y toca <strong>Compartir → Agregar a pantalla de inicio</strong>.
              </p>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default LandingView;
