'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';
import CircularGallery, { type CircularGalleryItem } from '../animations/CircularGallery';
import { currentSurah, isPlaying, playSurah, pause, resume } from '../../stores/playerStore';
import surahsData from '../../data/surahs.json';
import type { Surah } from '../../types/surah';

export interface SurahGalleryEntry {
  id: number;
  slug: string;
  arabicName: string;
  transliteration: string;
  englishName?: string;
  revelationType?: string;
  totalAyahs?: number;
  imageSrc?: string;
}

interface SurahCircularGalleryProps {
  surahs: SurahGalleryEntry[];
  variant: 'popular' | 'surahs';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawIslamicStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number) {
  ctx.save();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : outerR * 0.52;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, outerR * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function renderSurahCardImage(surah: SurahGalleryEntry, isActive: boolean, isThisPlaying: boolean): string {
  const width = 546;
  const height = 700;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, isActive ? '#0c3345' : '#082431');
  bg.addColorStop(1, '#03121a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle emerald radial glow at center
  const glow = ctx.createRadialGradient(width / 2, height * 0.44, 20, width / 2, height * 0.44, 260);
  glow.addColorStop(0, isActive ? 'rgba(52, 211, 153, 0.18)' : 'rgba(16, 185, 129, 0.1)');
  glow.addColorStop(1, 'rgba(3, 18, 26, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle dot grid pattern
  ctx.fillStyle = 'rgba(56, 148, 172, 0.08)';
  for (let gx = 28; gx < width - 20; gx += 32) {
    for (let gy = 28; gy < height - 20; gy += 32) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Inner card border frame
  ctx.strokeStyle = isActive ? 'rgba(52, 211, 153, 0.75)' : 'rgba(56, 148, 172, 0.48)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 18, 18, width - 36, height - 36, 18);
  ctx.stroke();

  // Top-left Surah number badge
  const numText = surah.id.toString().padStart(2, '0');
  ctx.fillStyle = isActive ? '#10b981' : 'rgba(16, 185, 129, 0.14)';
  ctx.strokeStyle = isActive ? '#34d399' : 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 44, 44, 78, 48, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isActive ? '#03141d' : '#34d399';
  ctx.font = '700 24px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numText, 83, 69);

  // Top-right revelation / ayah info
  if (surah.revelationType) {
    ctx.fillStyle = '#8baac0';
    ctx.font = '600 18px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const meta = surah.totalAyahs ? `${surah.revelationType} · ${surah.totalAyahs}` : surah.revelationType;
    ctx.fillText(meta, width - 48, 69);
  }

  // Center Arabic Calligraphy
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 88px Amiri, "Scheherazade New", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(surah.arabicName, width / 2, height * 0.43);

  // Subtle divider line
  const divGrad = ctx.createLinearGradient(width * 0.25, 0, width * 0.75, 0);
  divGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
  divGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.6)');
  divGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width * 0.22, height * 0.56);
  ctx.lineTo(width * 0.78, height * 0.56);
  ctx.stroke();

  // English meaning / transliteration subtitle inside card
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 30px "Plus Jakarta Sans", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(surah.transliteration, width / 2, height * 0.64);

  if (surah.englishName) {
    ctx.fillStyle = '#8baac0';
    ctx.font = '500 20px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.fillText(surah.englishName, width / 2, height * 0.71);
  }

  // Bottom-left Islamic geometric star
  drawIslamicStar(ctx, 72, height - 68, 22);

  // Bottom-right Play / Pause button box
  const btnSize = 54;
  const btnX = width - 44 - btnSize;
  const btnY = height - 44 - btnSize;
  ctx.fillStyle = isThisPlaying ? '#10b981' : 'rgba(16, 185, 129, 0.14)';
  ctx.strokeStyle = isThisPlaying ? '#34d399' : 'rgba(56, 148, 172, 0.55)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, btnX, btnY, btnSize, btnSize, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isThisPlaying ? '#03141d' : '#34d399';
  const pcx = btnX + btnSize / 2;
  const pcy = btnY + btnSize / 2;
  if (isThisPlaying) {
    ctx.fillRect(pcx - 8, pcy - 9, 5, 18);
    ctx.fillRect(pcx + 3, pcy - 9, 5, 18);
  } else {
    ctx.beginPath();
    ctx.moveTo(pcx - 6, pcy - 10);
    ctx.lineTo(pcx + 10, pcy);
    ctx.lineTo(pcx - 6, pcy + 10);
    ctx.closePath();
    ctx.fill();
  }

  return canvas.toDataURL('image/png');
}

export default function SurahCircularGallery({ surahs, variant }: SurahCircularGalleryProps) {
  const $currentSurah = useStore(currentSurah);
  const $isPlaying = useStore(isPlaying);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [renderedImages, setRenderedImages] = useState<string[] | null>(null);

  useEffect(() => {
    if (variant !== 'surahs') return;
    let alive = true;

    const drawAll = () => {
      if (!alive) return;
      setRenderedImages(
        surahs.map(surah => {
          const active = $currentSurah?.id === surah.id;
          const playing = active && $isPlaying;
          return renderSurahCardImage(surah, active, playing);
        })
      );
    };

    drawAll();

    const loadFonts = async () => {
      if (fontsLoaded) return;
      if ('fonts' in document) {
        try {
          await Promise.all([
            document.fonts.load('700 88px Amiri'),
            document.fonts.load('700 30px "Plus Jakarta Sans"')
          ]);
        } catch {
          // Ignore and wait for document.fonts.ready
        }
        await document.fonts.ready;
      }
      if (alive) {
        setFontsLoaded(true);
        drawAll();
      }
    };
    loadFonts();

    return () => {
      alive = false;
    };
  }, [surahs, variant, fontsLoaded, $currentSurah?.id, $isPlaying]);

  const items: CircularGalleryItem[] = useMemo(() => {
    if (variant === 'popular') {
      return surahs.map(surah => ({
        image: surah.imageSrc || '/popular-surahs/1.jpg',
        text: `${surah.arabicName}  ·  ${surah.transliteration}`,
        description: `Surah ${surah.transliteration} — Click to listen`,
        alt: `Surah ${surah.transliteration}`
      }));
    }

    return surahs.map((surah, idx) => ({
      image: renderedImages?.[idx] ?? '',
      text: surah.transliteration,
      description: `${surah.englishName || ''} · ${surah.totalAyahs || ''} Ayahs`,
      alt: `Surah ${surah.transliteration}`
    }));
  }, [surahs, variant, renderedImages]);

  const handleItemClick = (_item: CircularGalleryItem, index: number) => {
    const clicked = surahs[index];
    if (!clicked) return;
    const fullSurah = (surahsData as Surah[]).find(s => s.id === clicked.id);
    if (!fullSurah) return;

    if ($currentSurah?.id === clicked.id) {
      if ($isPlaying) pause();
      else resume();
    } else {
      playSurah({
        ...fullSurah,
        arabicName: clicked.arabicName,
        transliteration: clicked.transliteration
      });
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          height: 'clamp(480px, 58vw, 640px)',
          position: 'relative',
          width: '100%'
        }}
      >
        <CircularGallery
          items={items}
          bend={2}
          itemSize={1.12}
          gap={0.24}
          fadeEdges={0.08}
          autoScroll={variant === 'popular' ? -0.85 : 0.85}
          textColor="#ffffff"
          borderRadius={0.05}
          font="bold 26px Plus Jakarta Sans"
          scrollEase={0.05}
          openOnClick={false}
          onItemClick={handleItemClick}
        />
      </div>
      <p
        style={{
          textAlign: 'center',
          color: 'var(--muted)',
          fontSize: '0.85rem',
          marginTop: '0.25rem',
          letterSpacing: '0.02em'
        }}
      >
        Drag or scroll to browse · Click any Surah card to play
      </p>
    </div>
  );
}
