import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight, X } from 'lucide-react';

const RAMAS_FRANCISCANAS = [
  {
    id: 'primera',
    numero: '01',
    orden: 'Primera Orden',
    anio: '1209',
    dotColor: '#c2410c',
    fundador: 'San Francisco de Asís',
    titulo: 'Frailes Franciscanos',
    resumenCorto: 'Fraternidad apostólica, minoridad y evangelización itinerante',
    descripcion:
      'Religiosos consagrados que viven en comunidad fraternal siguiendo la Regla aprobada en 1209. Sirven a la Iglesia desde la predicación, la cercanía con los más sencillos y el cuidado pastoral.',
    expresiones:
      'Orden de Frailes Menores (OFM) · Frailes Menores Conventuales · Frailes Menores Capuchinos',
    vinculo:
      'Acompañan espiritualmente a la Familia Franciscana de la región norte y celebran junto a los jóvenes momentos clave como el Tránsito de San Francisco.',
  },
  {
    id: 'segunda',
    numero: '02',
    orden: 'Segunda Orden',
    anio: '1212',
    dotColor: '#d97706',
    fundador: 'Santa Clara de Asís',
    titulo: 'Hermanas Clarisas',
    resumenCorto: 'Vida contemplativa, pobreza evangélica y oración intercesora',
    descripcion:
      'Monjas de vida contemplativa fundadas por Santa Clara junto a San Francisco en San Damián. Con su silencio fecundo y adoración eucarística son el corazón orante de toda la Familia Franciscana.',
    expresiones:
      'Monjas Clarisas (OSC) · Clarisas Capuchinas · Clarisas Urbanistas',
    vinculo:
      'Su testimonio de entrega confiada inspira nuestras jornadas de oración comunitaria, vigilias y el rezo de la Corona Seráfica en los hogares de Pomalca.',
  },
  {
    id: 'tercera',
    numero: '03',
    orden: 'Tercera Orden',
    anio: '1221',
    dotColor: '#16a34a',
    fundador: 'San Francisco · Hermanos y Hermanas de Penitencia',
    titulo: 'OFS y Juventud Franciscana (JUFRA)',
    resumenCorto: 'Evangelio vivido en la familia, el estudio, el trabajo y el barrio',
    descripcion:
      'Laicos seglares y jóvenes que encarnamos el carisma franciscano en medio del mundo cotidiano. JUFRA es la rama juvenil que camina en unión fraterna y vital con la Orden Franciscana Seglar (OFS).',
    expresiones:
      'Orden Franciscana Seglar (OFS) · Juventud Franciscana (JUFRA) · Tercera Orden Regular (TOR)',
    vinculo:
      'Aquí nace y camina JUFRA Pomalca desde el 18 de mayo de 2000, reconocida oficialmente por la OFS el 3 de enero de 2024 y reunida cada domingo a las 5:00 PM.',
  },
];

const RamaEmblem = ({ id, color }) => {
  if (id === 'primera') {
    return (
      <span
        style={{
          fontSize: '1.35rem',
          fontWeight: 900,
          color,
          lineHeight: 1,
          fontFamily: 'Georgia, serif',
        }}
      >
        T
      </span>
    );
  }
  if (id === 'segunda') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="11" r="6" />
        <line x1="12" y1="7.5" x2="12" y2="14.5" />
        <line x1="8.5" y1="11" x2="15.5" y2="11" />
        <line x1="12" y1="17" x2="12" y2="21" />
        <line x1="9.5" y1="19" x2="14.5" y2="19" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <line x1="8" y1="8.5" x2="16" y2="8.5" />
      <line x1="12" y1="8.5" x2="12" y2="16.5" />
    </svg>
  );
};

const FamiliaFranciscanaPublicSection = ({ config }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isComparativoOpen, setIsComparativoOpen] = useState(false);

  const activeRama = RAMAS_FRANCISCANAS[activeIndex] || RAMAS_FRANCISCANAS[0];

  useEffect(() => {
    if (!isComparativoOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsComparativoOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isComparativoOpen]);

  const kickerSub = config?.familiaTitulo || 'Las Tres Ramas de la Familia Franciscana';
  const descripcion =
    config?.familiaDescripcion ||
    'La espiritualidad de San Francisco se divide en tres ramas que conforman nuestra gran familia. Caminamos unidos compartiendo el mismo carisma, el ideal de vida evangélica y la misión de llevar paz y bien al mundo.';

  return (
    <section id="familia" className="familia-section">
      <div className="familia-container">
        {/* Cabecera */}
        <div className="familia-header">
          <div style={{ maxWidth: '640px' }}>
            <div className="familia-kicker">
              Familia Global · {kickerSub}
            </div>
            <h2 className="familia-title">Nuestra Familia Franciscana</h2>
            <p className="familia-desc">{descripcion}</p>
          </div>

          <div className="familia-header-cta">
            <Link to="/familia" target="_blank" className="familia-primary-btn">
              <BookOpen size={16} strokeWidth={2.2} />
              <span>Conocer más de la familia franciscana</span>
            </Link>
            <span className="familia-cta-caption">
              Más de 800 años de historia · Primera, Segunda y Tercera Orden
            </span>
          </div>
        </div>

        {/* Contenido interactivo: Selector Izquierda + Ficha Derecha */}
        <div className="familia-split-grid">
          <div className="familia-cards-col" role="tablist" aria-label="Ramas de la Familia Franciscana">
            {RAMAS_FRANCISCANAS.map((rama, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={rama.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`familia-branch-card ${isSelected ? 'active' : ''}`}
                >
                  <div className="familia-branch-top">
                    <span className="familia-branch-meta">
                      <span
                        className="familia-branch-dot"
                        style={{ backgroundColor: rama.dotColor }}
                      />
                      <span className="familia-branch-orden">{rama.orden}</span>
                      <span className="familia-branch-year">· {rama.anio}</span>
                    </span>
                    <span
                      className="familia-branch-num"
                      style={{ color: isSelected ? '#c2410c' : '#a8a29e' }}
                    >
                      {rama.numero}
                    </span>
                  </div>

                  <div className="familia-branch-name">{rama.titulo}</div>
                  <div className="familia-branch-summary">{rama.resumenCorto}</div>
                </button>
              );
            })}
          </div>

          {/* Ficha de detalle de la rama seleccionada */}
          <div className="familia-detail-card" role="tabpanel">
            <div>
              <div className="familia-detail-header">
                <div>
                  <div
                    className="familia-detail-kicker"
                    style={{ color: activeRama.dotColor }}
                  >
                    {activeRama.orden} · Fundada en {activeRama.anio} · {activeRama.fundador}
                  </div>
                  <h3 className="familia-detail-title">{activeRama.titulo}</h3>
                </div>
                <div className="familia-detail-emblem" aria-hidden="true">
                  <RamaEmblem id={activeRama.id} color={activeRama.dotColor} />
                </div>
              </div>

              <p className="familia-detail-desc">{activeRama.descripcion}</p>

              <div className="familia-detail-block">
                <div className="familia-detail-block-label">
                  Expresiones y órdenes hermanas
                </div>
                <div className="familia-detail-block-strong">
                  {activeRama.expresiones}
                </div>
              </div>

              <div className="familia-detail-block">
                <div
                  className="familia-detail-block-label"
                  style={{ color: '#c2410c' }}
                >
                  Vínculo vivo con JUFRA Pomalca
                </div>
                <p className="familia-detail-vinculo">{activeRama.vinculo}</p>
              </div>
            </div>

            <div className="familia-detail-footer">
              <button
                type="button"
                className="familia-next-btn"
                onClick={() => setActiveIndex((prev) => (prev + 1) % RAMAS_FRANCISCANAS.length)}
              >
                <span>Explorar siguiente rama</span>
                <ArrowRight size={15} strokeWidth={2.2} />
              </button>

              <button
                type="button"
                className="familia-comparativo-link"
                onClick={() => setIsComparativoOpen(true)}
              >
                Ver cuadro comparativo de las 3 órdenes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Cuadro Comparativo de las 3 Órdenes */}
      {isComparativoOpen &&
        createPortal(
          <div
            className="modal-overlay modal-overlay-blur familia-modal-overlay"
            onClick={() => setIsComparativoOpen(false)}
          >
            <div
              className="modal-content modal-elastic familia-comparativo-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="familia-comparativo-header">
                <div>
                  <div className="familia-comparativo-kicker">
                    Familia Global · Carisma Compartido
                  </div>
                  <h3 className="familia-comparativo-title">
                    Las Tres Ramas de la Familia Franciscana
                  </h3>
                </div>
                <button
                  type="button"
                  className="familia-comparativo-close"
                  aria-label="Cerrar cuadro comparativo"
                  onClick={() => setIsComparativoOpen(false)}
                >
                  <X size={16} strokeWidth={2.2} />
                </button>
              </div>

              <p className="familia-comparativo-intro">
                Desde el siglo XIII, el espíritu del Evangelio vivido por San Francisco y Santa Clara de Asís floreció en tres órdenes complementarias que hoy caminan unidas en el Perú y en más de 110 países.
              </p>

              <div className="familia-comparativo-list">
                {RAMAS_FRANCISCANAS.map((rama) => (
                  <div key={rama.id} className="familia-comparativo-row">
                    <div className="familia-comparativo-left">
                      <div className="familia-branch-meta" style={{ marginBottom: '0.35rem' }}>
                        <span
                          className="familia-branch-dot"
                          style={{ backgroundColor: rama.dotColor }}
                        />
                        <span className="familia-branch-orden" style={{ fontSize: '0.8rem' }}>
                          {rama.orden}
                        </span>
                        <span className="familia-branch-year" style={{ fontSize: '0.8rem' }}>
                          · {rama.anio}
                        </span>
                      </div>
                      <div className="familia-comparativo-row-title">{rama.titulo}</div>
                    </div>

                    <div className="familia-comparativo-right">
                      <p className="familia-comparativo-row-desc">{rama.descripcion}</p>
                      <div className="familia-comparativo-row-exp">{rama.expresiones}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="familia-comparativo-footer">
                <button
                  type="button"
                  className="familia-comparativo-ok-btn"
                  onClick={() => setIsComparativoOpen(false)}
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

export default FamiliaFranciscanaPublicSection;
