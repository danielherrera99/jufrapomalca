import React, { useState, useEffect } from 'react';
import { getImageUrl } from '../config/api';
import GaleriaCoverArt from './GaleriaCoverArt';

const VARIANT_BY_PLATFORM = {
  tiktok: ['recuerdos', 'espiritualidad', 'eventos', 'general', 'apostolado'],
  instagram: ['espiritualidad', 'retiro', 'eventos', 'apostolado'],
  youtube: ['espiritualidad', 'eventos', 'apostolado', 'recuerdos'],
  facebook: ['eventos', 'apostolado', 'general', 'retiro'],
};

const SocialMediaCover = ({ src, alt = '', plataforma = 'instagram', seed = 0, height = '140px' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const variants = VARIANT_BY_PLATFORM[String(plataforma || '').toLowerCase()] || VARIANT_BY_PLATFORM.instagram;
  const fallbackCat = variants[Math.abs(Number(seed) || 0) % variants.length];
  const resolvedSrc = src ? (src.startsWith('/') ? src : getImageUrl(src)) : '';

  if (resolvedSrc && !imgError) {
    return (
      <img
        src={resolvedSrc}
        alt={alt}
        onError={() => setImgError(true)}
        style={{ width: '100%', height, objectFit: 'cover', display: 'block' }}
      />
    );
  }

  return <GaleriaCoverArt categoria={fallbackCat} height={height} />;
};

export default SocialMediaCover;
