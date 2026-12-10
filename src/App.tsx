import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';

import garmentHeroImg from './assets/images/garment_hero_sage_1796690696426.jpg';
import garmentShowcaseStudioImg from './assets/images/garment_showcase_studio_1796690694241.jpg';
import garmentShowcaseRidgeImg from './assets/images/garment_showcase_ridge_1796690694991.jpg';
import garmentShowcaseDuskImg from './assets/images/garment_showcase_dusk_1796690694015.jpg';
import garmentWeatherStormImg from './assets/images/garment_weather_storm_1796690695248.jpg';
import garmentDetailCollarImg from './assets/images/garment_detail_collar_1796690695493.jpg';

gsap.registerPlugin(ScrollTrigger);

type ColorwayId = 'sage' | 'basalt' | 'glacier';
type SizeLabel = 'S' | 'M' | 'L' | 'XL';

interface BagItem {
  colorway: ColorwayId;
  size: SizeLabel;
  price: number;
  qty: number;
}

const COLORWAY_META: Record<ColorwayId, { name: string; dot: string }> = {
  sage: { name: 'Alpine Sage', dot: '#48634B' },
  basalt: { name: 'Basalt Black', dot: '#222624' },
  glacier: { name: 'Glacier Silver', dot: '#B4BDB8' },
};

const UNIT_PRICE = 340;

const SIZE_OPTIONS: {
  size: SizeLabel;
  chest: string;
  length: string;
  scale: number;
}[] = [
  { size: 'S', chest: '96 cm', length: '71 cm', scale: 0.97 },
  { size: 'M', chest: '102 cm', length: '73 cm', scale: 1.0 },
  { size: 'L', chest: '108 cm', length: '75 cm', scale: 1.03 },
  { size: 'XL', chest: '114 cm', length: '77 cm', scale: 1.06 },
];

const SHOWCASE_STAGES = [
  {
    src: garmentShowcaseStudioImg,
    alt: 'Material Field Shell worn in a minimalist honed concrete architectural gallery',
    title: 'Architectural Cut',
    sub: '3-layer Japanese micro-ripstop tailored for clean movement',
  },
  {
    src: garmentShowcaseRidgeImg,
    alt: 'Hiker wearing the matte Alpine Sage Field Shell across a sunlit granite ridge',
    title: 'Built for Exposure',
    sub: 'Articulated raglan sleeves and breathable venting on steep ascents',
  },
  {
    src: garmentShowcaseDuskImg,
    alt: 'Material Field Shell worn beside a calm alpine lake at twilight',
    title: 'Dusk to Basecamp',
    sub: 'Windproof storm collar built for shifting mountain weather',
  },
];

function ResilientImage({
  src,
  alt,
  className,
  id,
  dataFinish,
  style,
  width,
  height,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  id?: string;
  dataFinish?: ColorwayId;
  style?: React.CSSProperties;
  width?: number;
  height?: number;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`img-fallback ${className ?? ''}`} role="img" aria-label={alt}>
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M8 3h8l4 5-3 2v11H7V10L4 8l4-5z" strokeLinejoin="round" />
        </svg>
        <span>{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      id={id}
      data-finish={dataFinish}
      style={style}
      width={width}
      height={height}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [colorway, setColorway] = useState<ColorwayId>('sage');
  const [size, setSize] = useState<SizeLabel>('M');
  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [checkedOut, setCheckedOut] = useState<boolean>(false);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);
  const selectedConfigRef = useRef<{
    colorway: ColorwayId;
    size: SizeLabel;
  }>({ colorway: 'sage', size: 'M' });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 10;
      targetRotX = -ny * 8;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.4).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter(
        (el): el is HTMLElement => el !== null
      );
      if (showcaseRef.current && frames.length === 3) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: '+=200%',
            pin: true,
            scrub: 0.65,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * 2.5;
              let nextIdx = 0;
              if (t >= 2.02) nextIdx = 2;
              else if (t >= 0.97) nextIdx = 1;

              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionBlur(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionBlur(false);
                }, 100);
              }
            },
          },
        });

        const wipeStarts = [0.25, 1.3];
        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            wipeStarts[i - 1]
          );
        });
        tl.set({}, {}, 2.5);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 28,
          scale: 0.97,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      if (checkoutTimerRef.current !== null) {
        window.clearTimeout(checkoutTimerRef.current);
        checkoutTimerRef.current = null;
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 110);
    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath =
        i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const selectColorway = (nextColorway: ColorwayId) => {
    selectedConfigRef.current.colorway = nextColorway;
    setColorway(nextColorway);
  };

  const selectSize = (nextSize: SizeLabel) => {
    selectedConfigRef.current.size = nextSize;
    setSize(nextSize);
  };

  const cancelPendingCheckout = () => {
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
      checkoutTimerRef.current = null;
      setCheckedOut(false);
    }
  };

  const addToBag = () => {
    cancelPendingCheckout();
    const activeCfg = selectedConfigRef.current;
    setBag((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.colorway === activeCfg.colorway && item.size === activeCfg.size
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          colorway: activeCfg.colorway,
          size: activeCfg.size,
          price: UNIT_PRICE,
          qty: 1,
        },
      ];
    });
    setDrawerOpen(true);
  };

  const updateBagQty = (idx: number, delta: number) => {
    cancelPendingCheckout();
    setBag((prev) => {
      const next = [...prev];
      const updatedQty = next[idx].qty + delta;
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: updatedQty };
      }
      return next;
    });
  };

  const handleCheckout = () => {
    if (checkedOut) return;
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
    }
    setCheckedOut(true);
    checkoutTimerRef.current = window.setTimeout(() => {
      checkoutTimerRef.current = null;
      setBag([]);
      setCheckedOut(false);
      setDrawerOpen(false);
    }, 1400);
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  const activeSizeInfo =
    SIZE_OPTIONS.find((s) => s.size === size) ?? SIZE_OPTIONS[1];

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      {/* Strict 3-Zone Top Bar: Wordmark — Single-Line Nav — Bag Action */}
      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-wordmark">
            Material
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#showcase" className="nav-link">
              Lookbook
            </a>
            <a href="#performance" className="nav-link">
              Performance
            </a>
            <a href="#craft" className="nav-link">
              Construction
            </a>
            <a href="#order" className="nav-link">
              Shop
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="bag-cta-btn"
              id="bag-trigger"
              aria-label={`Open shopping bag, ${totalQty} items`}
              onClick={() => setDrawerOpen(true)}
            >
              <span>Bag</span>
              <span className="bag-count tabular-nums" id="bag-count">
                {totalQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: Asymmetric Split Hero */}
        <section id="hero" className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-meta">
                <span>3-Layer Shell</span>
                <span aria-hidden="true">·</span>
                <span>20,000 mm Waterproof</span>
                <span aria-hidden="true">·</span>
                <span>420 g</span>
              </div>

              <h1 className="hero-title">Tailored for altitude.</h1>
              <p className="hero-sub">
                A seam-sealed 3-layer shell jacket engineered for exposed ridge
                ascents and daily city transit—shedding steady downpours while
                breathing effortlessly in motion.
              </p>

              <div className="hero-actions">
                <a href="#order" className="btn btn-primary">
                  Shop Field Shell
                </a>
                <a href="#showcase" className="btn btn-ghost">
                  Explore Lookbook
                </a>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef} id="hero-stage">
              <div
                className="garment-tilt-wrap"
                ref={tiltWrapRef}
                id="garment-tilt-wrap"
              >
                <ResilientImage
                  src={garmentHeroImg}
                  alt={`Material Field Shell jacket in ${COLORWAY_META[colorway].name} matte 3-layer nylon`}
                  className="garment-hero-img"
                  id="hero-garment-img"
                  dataFinish={colorway}
                  width={900}
                  height={1200}
                  fallbackTitle="Material Field Shell"
                />
              </div>
              <div
                className="garment-shadow"
                ref={shadowRef}
                aria-hidden="true"
              />

              <div
                className="hero-swatches"
                role="radiogroup"
                aria-label="Select jacket colorway"
              >
                {(Object.keys(COLORWAY_META) as ColorwayId[]).map((key) => {
                  const meta = COLORWAY_META[key];
                  const isActive = colorway === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      className={`swatch-btn${isActive ? ' is-active' : ''}`}
                      data-finish={key}
                      aria-checked={isActive}
                      aria-label={`${meta.name} colorway`}
                      onClick={() => selectColorway(key)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: meta.dot }}
                      />
                      <span className="swatch-label">{meta.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned 3-Stage Environmental Lookbook Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div className="showcase-viewport" id="showcase-viewport">
            <div className="showcase-frames" id="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.title}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                  data-index={i}
                >
                  <ResilientImage
                    src={stage.src}
                    alt={stage.alt}
                    className="showcase-img"
                    fallbackTitle={stage.title}
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <span className="caption-index">
                  0{activeStage + 1} / 0{SHOWCASE_STAGES.length}
                </span>
                <h2 className="caption-title" id="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div
                className="showcase-dots"
                role="tablist"
                aria-label="Lookbook scenes"
              >
                {SHOWCASE_STAGES.map((stage, i) => (
                  <button
                    key={stage.title}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    aria-label={`Scene ${i + 1}: ${stage.title}`}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive Weather Protection Comparison Slider */}
        <section id="performance" className="thermal-section">
          <div className="container thermal-grid">
            <div
              className="comparison-wrap"
              ref={compWrapRef}
              id="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              <div className="comparison-layer comparison-hot">
                <ResilientImage
                  src={garmentShowcaseRidgeImg}
                  alt="Material Field Shell worn comfortably in sunlit dry alpine conditions"
                  className="comparison-img"
                  fallbackTitle="25K Breathable Trail"
                />
              </div>

              <div
                className="comparison-layer comparison-cold"
                id="comparison-cold"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 380ms var(--ease-out)'
                    : 'none',
                }}
              >
                <ResilientImage
                  src={garmentWeatherStormImg}
                  alt="Water droplets beading cleanly off the Material Field Shell hydrophobic DWR fabric in alpine rain"
                  className="comparison-img"
                  fallbackTitle="20K Storm Shield"
                />
              </div>

              <div
                className={`comparison-handle${
                  splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
                }`}
                id="comparison-handle"
                role="slider"
                tabIndex={0}
                aria-label="Compare storm waterproofing and breathable comfort"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                  transition: splitAnimate
                    ? 'left 380ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <polyline
                      points="176 144 208 176 176 208"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="48"
                      y1="176"
                      x2="208"
                      y2="176"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="80 112 48 80 80 48"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="208"
                      y1="80"
                      x2="48"
                      y2="80"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="thermal-copy">
              <h2 className="section-title">Storm shield. Open breathability.</h2>
              <p className="section-sub">
                A zero-PFC water-repellent face fabric sheds relentless sleet and
                rain, while our microporous membrane vents excess body heat on
                steep climbs.
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="Weather rating mode"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                  aria-selected={splitPct >= 98}
                  onClick={() => updateSplit(100, true)}
                >
                  20K Stormproof
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                  aria-selected={splitPct <= 2}
                  onClick={() => updateSplit(0, true)}
                >
                  25K Breathable
                </button>
              </div>

              <div className="thermal-metrics">
                <div className="metric-item">
                  <span className="metric-value tabular-nums">20,000 mm</span>
                  <span className="metric-label">Hydrostatic head</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value tabular-nums">25,000 g/m²</span>
                  <span className="metric-label">24h moisture vapor</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Asymmetric 3-Tile Editorial Bento */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <h2 className="section-title">Constructed for longevity.</h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <ResilientImage
                  src={garmentDetailCollarImg}
                  alt="Macro view of articulated storm collar, bonded seam tape, and coated matte black waterproof zipper"
                  className="bento-img"
                  fallbackTitle="AquaGuard Storm Collar"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">AquaGuard Storm Collar</h3>
                  <p className="bento-sub">
                    13 mm micro-taped seams with urethane-coated center zip
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <div className="membrane-diagram" aria-label="3-layer textile construction">
                  <div className="membrane-layer">
                    <span>
                      <span className="membrane-index">01</span>
                      <span className="membrane-name">40D Matte Nylon Ripstop</span>
                    </span>
                    <span className="membrane-spec">Zero-PFC DWR</span>
                  </div>
                  <div className="membrane-layer">
                    <span>
                      <span className="membrane-index">02</span>
                      <span className="membrane-name">Microporous Membrane</span>
                    </span>
                    <span className="membrane-spec">20K / 25K</span>
                  </div>
                  <div className="membrane-layer">
                    <span>
                      <span className="membrane-index">03</span>
                      <span className="membrane-name">15D Soft Tricot Backer</span>
                    </span>
                    <span className="membrane-spec">Next-to-skin</span>
                  </div>
                </div>
                <div className="bento-footer bento-footer-light">
                  <h3 className="bento-title">3-Layer Laminate</h3>
                  <p className="bento-sub">
                    Quiet matte hand-feel without crinkle or stiffness
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title tabular-nums">420 g</h3>
                    <p className="bento-sub">Packable shell weight (Size M)</p>
                  </div>
                  <span className="spec-label-mono">3L Ripstop</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: Interactive Colorway & Size Configurator + Order */}
        <section id="order" className="order-section">
          <div className="container order-grid">
            <div className="order-preview" id="order-preview">
              <ResilientImage
                src={garmentHeroImg}
                alt={`Configured Material Field Shell in ${COLORWAY_META[colorway].name}, Size ${size}`}
                className="order-garment-img"
                id="order-garment-img"
                dataFinish={colorway}
                width={900}
                height={1200}
                style={{ transform: `scale(${activeSizeInfo.scale})` }}
                fallbackTitle="Material Field Shell"
              />
              <div className="order-fit-caption tabular-nums">
                Size {size} · Chest {activeSizeInfo.chest} · Length{' '}
                {activeSizeInfo.length}
              </div>
            </div>

            <div className="order-panel">
              <h2 className="section-title">Material Field Shell</h2>
              <p className="order-price tabular-nums" id="order-price">
                ${UNIT_PRICE}
              </p>

              <div className="config-group">
                <span className="config-label">Colorway</span>
                <div className="option-row" id="order-finish-row">
                  {(Object.keys(COLORWAY_META) as ColorwayId[]).map((key) => {
                    const meta = COLORWAY_META[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`pill-option${
                          colorway === key ? ' is-active' : ''
                        }`}
                        onClick={() => selectColorway(key)}
                      >
                        <span
                          className="dot"
                          style={{ background: meta.dot }}
                        />
                        {meta.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="config-group">
                <span className="config-label">Size</span>
                <div className="option-row" id="order-size-row">
                  {SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.size}
                      type="button"
                      className={`pill-option${
                        size === opt.size ? ' is-active' : ''
                      }`}
                      onClick={() => selectSize(opt.size)}
                    >
                      {opt.size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="spec-list">
                <div className="spec-row">
                  <span className="spec-key">Weather Rating</span>
                  <span className="spec-val">20,000 mm / 25,000 g/m²</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Fabric</span>
                  <span className="spec-val">40D 3-layer Japanese nylon ripstop</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Fit Profile</span>
                  <span className="spec-val">
                    Articulated alpine cut · {activeSizeInfo.chest} chest
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Warranty</span>
                  <span className="spec-val">Lifetime seam &amp; zipper repair</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-full"
                id="add-to-bag-btn"
                onClick={addToBag}
              >
                <span className="btn-label tabular-nums" id="add-to-bag-label">
                  Add to Bag - ${UNIT_PRICE}
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <span className="footer-brand">Material</span>
            <span>Tailored for altitude.</span>
          </div>
          <div className="footer-right">
            <button
              type="button"
              className="theme-switch-btn"
              id="theme-toggle"
              aria-label="Toggle color theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? 'Dark mode' : 'Light mode'}
            </button>
            <span>© 2026 Material</span>
          </div>
        </div>
      </footer>

      {/* Slide-Over Order Bag Drawer */}
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            Bag
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="Close bag"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="200"
                y1="56"
                x2="56"
                y2="200"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="200"
                x2="56"
                y2="56"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body" id="drawer-body">
          <div className="drawer-empty" id="drawer-empty" hidden={bag.length > 0}>
            <p>Your bag is empty.</p>
            <a
              href="#order"
              className="btn btn-primary btn-sm"
              id="drawer-empty-cta"
              onClick={() => setDrawerOpen(false)}
            >
              Select Field Shell
            </a>
          </div>

          <div className="drawer-items" id="drawer-items" hidden={bag.length === 0}>
            {bag.map((item, idx) => (
              <div key={`${item.colorway}-${item.size}`} className="bag-item">
                <ResilientImage
                  src={garmentHeroImg}
                  alt={`Material Field Shell in ${COLORWAY_META[item.colorway].name}`}
                  className="bag-item-thumb"
                  dataFinish={item.colorway}
                  fallbackTitle="Shell"
                />
                <div className="bag-item-info">
                  <div className="bag-item-name">Material Field Shell</div>
                  <div className="bag-item-meta tabular-nums">
                    {COLORWAY_META[item.colorway].name} · Size {item.size} ($
                    {item.price})
                  </div>
                  <div className="bag-qty-row">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Decrease quantity"
                      onClick={() => updateBagQty(idx, -1)}
                    >
                      -
                    </button>
                    <span className="bag-qty tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Increase quantity"
                      onClick={() => updateBagQty(idx, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="drawer-footer" id="drawer-footer" hidden={bag.length === 0}>
          <div className="drawer-total-row">
            <span>Total</span>
            <span className="drawer-total tabular-nums" id="drawer-total">
              ${totalPrice}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-full"
            id="checkout-btn"
            disabled={checkedOut}
            onClick={handleCheckout}
          >
            {checkedOut ? 'Order Confirmed — Preparing Shipment' : 'Checkout'}
          </button>
        </div>
      </aside>
    </>
  );
}
