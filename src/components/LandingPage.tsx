import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BatteryCharging,
  Bot,
  Check,
  ChevronRight,
  CirclePlay,
  Cpu,
  Globe2,
  Navigation,
  QrCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { PREVIEW_ONLY } from "@/lib/preview";

const asset = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

export function LandingPage() {
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  const [videoOpen, setVideoOpen] = useState(false);
  const [filmVisible, setFilmVisible] = useState(false);
  const filmRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setFilmVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "160px" },
    );
    if (filmRef.current) observer.observe(filmRef.current);
    return () => observer.disconnect();
  }, []);
  const [feature, setFeature] = useState(0);
  const features = [
    {
      icon: BatteryCharging,
      zh: "三槽能源共享",
      en: "Three-slot sharing",
      body: "借用、歸還，以實體取放結果確認服務完成。",
      english: "Borrow and return with physical slot verification.",
      position: "fc-hotspot-top",
    },
    {
      icon: Cpu,
      zh: "邊緣感知",
      en: "Onboard perception",
      body: "整合相機、雷達與邊緣運算，支援室內移動。",
      english: "Camera, LiDAR and edge computing support indoor movement.",
      position: "fc-hotspot-middle",
    },
    {
      icon: Navigation,
      zh: "自主移動",
      en: "Indoor navigation",
      body: "掃描固定服務點，讓機器人前往鄰近位置。",
      english: "Scan a fixed service point to request the robot nearby.",
      position: "fc-hotspot-bottom",
    },
  ];
  const stories = [
    {
      icon: BatteryCharging,
      title: "手機快沒電？",
      english: "Running low?",
      body: "選擇借用或歸還，讓機器人前往固定服務點。",
      en: "Request a power bank or arrange a return at a fixed service point.",
      color: "indigo",
    },
    {
      icon: Navigation,
      title: "不熟悉怎麼走？",
      english: "Finding your way?",
      body: "選擇已建檔的目的地，取得場域導引服務。",
      en: "Choose a registered destination for indoor guidance.",
      color: "teal",
    },
    {
      icon: Sparkles,
      title: "等待，也能有發現。",
      english: "Discover while you wait.",
      body: "讀一則文物故事，從場域知識庫延伸探索。",
      en: "Discover an artifact story and explore the venue knowledge library.",
      color: "amber",
    },
  ];
  return (
    <main className="fc-landing">
      <div className="fc-hero-wrap">
        <nav className="fc-site-nav" aria-label={t("主要導覽", "Main navigation")}>
          <Link to="/" className="fc-wordmark">
            <span>
              <Zap size={23} fill="currentColor" />
            </span>
            FlowCharge
          </Link>
          <div className="fc-nav-actions">
            <button type="button" onClick={() => scrollTo("experience")} className="fc-nav-link">
              {t("服務體驗", "Experience")}
            </button>
            <Link to="/preview" search={{ scenario: "serving" }} className="fc-nav-link">
              {t("操作預覽", "UI preview")}
            </Link>
            <LanguageToggle light />
          </div>
        </nav>
        <section className="fc-hero">
          <div className="fc-hero-copy">
            <div className="fc-hero-kicker">
              <span />
              {t("智慧場域服務機器人", "SMART VENUE SERVICE ROBOT")}
            </div>
            <h1>
              {t("需要服務，", "Need a hand?")}
              <br />
              <em>{t("交給 FlowCharge。", "Here comes FlowCharge.")}</em>
            </h1>
            <p>
              {t(
                "從行動電源借還、室內導引，到認識場域的每個故事。掃描服務點，讓服務來到您附近。",
                "Power bank sharing, indoor guidance and stories worth discovering. Scan a service point and bring service closer.",
              )}
            </p>
            <div className="fc-hero-buttons">
              <Link
                to="/call"
                preload="render"
                search={{ location: "E1", demo: true }}
                className="fc-button fc-button-white"
              >
                {t("體驗服務", "Try the experience")}
                <ArrowRight size={19} />
              </Link>
              <button
                type="button"
                onClick={() => scrollTo("film")}
                className="fc-button fc-button-glass"
              >
                <CirclePlay size={21} />
                {t("觀看介紹", "Watch the film")}
                <span>2:47</span>
              </button>
            </div>
            <div className="fc-hero-proof">
              <span>
                <QrCode size={17} />
                {t("免安裝，掃碼即用", "Scan. No app needed.")}
              </span>
              <span>
                <ShieldCheck size={17} />
                {t("實體操作確認", "Physical verification")}
              </span>
            </div>
            <button
              type="button"
              className="fc-explore-link"
              onClick={() => scrollTo("experience")}
            >
              {t("探索 FlowCharge", "Explore FlowCharge")}
              <ArrowDown size={16} />
            </button>
          </div>
          <div className="fc-hero-visual">
            <div className="fc-orbit fc-orbit-one" />
            <div className="fc-orbit fc-orbit-two" />
            <div className="fc-hero-glow" />
            <span className="fc-visual-coordinate">FLOWCHARGE / 01</span>
            <img
              className="fc-robot-image"
              src={asset("flowcharge-real.webp")}
              alt={t(
                "FlowCharge 實體服務機器人，搭載三個行動電源槽、雷達與相機",
                "The physical FlowCharge robot with three power bank slots, LiDAR and a camera",
              )}
              width="1122"
              height="1402"
              fetchPriority="high"
            />
            <div className="fc-floor-shadow" />
            {features.map((f, i) => (
              <button
                key={f.en}
                type="button"
                className={`fc-hotspot ${f.position} ${feature === i ? "is-active" : ""}`}
                onClick={() => setFeature(i)}
                aria-pressed={feature === i}
              >
                <f.icon size={17} />
                <span>{t(f.zh, f.en)}</span>
              </button>
            ))}
            <div className="fc-feature-caption" aria-live="polite">
              <span>0{feature + 1}</span>
              <p>{t(features[feature].body, features[feature].english)}</p>
            </div>
          </div>
        </section>
        <div className="fc-hero-ribbon">
          <span>{PREVIEW_ONLY ? t("新版獨立預覽", "NEW DESIGN PREVIEW") : "FLOWCHARGE"}</span>
          <span>
            {PREVIEW_ONLY
              ? t("模擬體驗・不控制實體機器人", "Simulated experience · no physical robot control")
              : t("能源共享・場域導引・知識推廣", "Power sharing · indoor guidance · discovery")}
          </span>
        </div>
      </div>
      <section id="experience" className="fc-section">
        <div className="fc-section-title">
          <div>
            <p className="fc-eyebrow">{t("從一個需求開始", "MADE FOR YOUR VISIT")}</p>
            <h2>{t("讓參訪，少一點奔波。", "More exploring. Less running around.")}</h2>
          </div>
          <p>
            {t(
              "同一個服務入口，照顧旅途中不同的需要。",
              "One service point for the little things that make a visit easier.",
            )}
          </p>
        </div>
        <div className="fc-story-grid">
          {stories.map((s, i) => (
            <article className={`fc-story fc-story-${s.color}`} key={s.english}>
              <div>
                <s.icon size={25} />
                <span>0{i + 1}</span>
              </div>
              <h3>{t(s.title, s.english)}</h3>
              <p>{t(s.body, s.en)}</p>
              {i === 2 ? (
                <Link to="/knowledge">
                  {t("探索知識庫", "Discover the library")}
                  <ChevronRight size={18} />
                </Link>
              ) : (
                <Link to="/call" search={{ location: "E1", demo: true }}>
                  {t("開始體驗", "Explore")}
                  <ChevronRight size={18} />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
      <section id="film" ref={filmRef} className="fc-film-section">
        <div className="fc-section fc-film-layout">
          <div>
            <p className="fc-eyebrow">{t("看看它如何運作", "MEET FLOWCHARGE")}</p>
            <h2>
              {t("從網頁上的請求，", "From a tap on your phone")}
              <br />
              {t("到身邊的實體服務。", "to a service beside you.")}
            </h2>
            <p>
              {t(
                "透過專案影片認識 FlowCharge 的設計與服務。點擊播放，觀看完整 2 分 47 秒介紹。",
                "Meet the project, its design and its service. Play the full 2 minute 47 second introduction.",
              )}
            </p>
            <div className="fc-film-facts">
              <span>
                <Check size={17} />
                {t("實機專案介紹", "Project introduction")}
              </span>
              <span>
                <Check size={17} />
                {t("點擊後播放", "Play when you choose")}
              </span>
            </div>
          </div>
          <div className="fc-video-frame">
            {videoOpen ? (
              <iframe
                title={t("FlowCharge 專案介紹影片", "FlowCharge project film")}
                src="https://www.youtube.com/embed/io4fjYA4KwA?autoplay=1&playsinline=1&rel=0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                className="fc-video-poster"
                onClick={() => setVideoOpen(true)}
                aria-label={t("播放 FlowCharge 專案介紹影片", "Play the FlowCharge project film")}
              >
                {filmVisible && (
                  <img
                    src={asset("flowcharge-design.webp")}
                    alt=""
                    width="1397"
                    height="1126"
                    loading="lazy"
                  />
                )}
                <span className="fc-play-icon">
                  <CirclePlay size={54} strokeWidth={1.5} />
                </span>
                <span className="fc-video-label">
                  FlowCharge
                  <span>{t("設計示意 · 專案影片 02:47", "DESIGN VISUAL · FILM 02:47")}</span>
                </span>
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="fc-section fc-confidence">
        <div className="fc-section-title">
          <div>
            <p className="fc-eyebrow">{t("服務背後的設計", "DESIGNED TO WORK TOGETHER")}</p>
            <h2>{t("每一步，都有確認。", "A service built on confirmation.")}</h2>
          </div>
        </div>
        <div className="fc-confidence-grid">
          <article>
            <ShieldCheck size={25} />
            <h3>{t("取放後，再確認完成", "Confirm before completing")}</h3>
            <p>{t("以槽位感測驗證實際取放結果。", "Slot sensing verifies physical handling.")}</p>
          </article>
          <article>
            <Bot size={25} />
            <h3>{t("感知環境，再前往", "Sense, then navigate")}</h3>
            <p>
              {t(
                "結合雷達、影像與分層控制支援室內移動。",
                "LiDAR, vision and layered control support indoor movement.",
              )}
            </p>
          </article>
          <article>
            <Globe2 size={25} />
            <h3>{t("換個場域，延伸服務", "Adapt to another venue")}</h3>
            <p>
              {t(
                "內容可換資料；實機部署另需建圖與安全校正。",
                "Swap content datasets; physical deployment needs mapping and safety calibration.",
              )}
            </p>
          </article>
        </div>
      </section>
      <section className="fc-final-cta">
        <div>
          <p className="fc-eyebrow">{t("準備好體驗了嗎", "YOUR TURN")}</p>
          <h2>{t("從您的手機開始。", "Start with your phone.")}</h2>
          <p>
            {t(
              "選擇服務，或切換操作情境，看看新的手機介面。",
              "Try a service or choose a scenario to explore the new mobile interface.",
            )}
          </p>
        </div>
        <div>
          <Link
            to="/call"
            search={{ location: "E1", demo: true }}
            className="fc-button fc-button-primary"
          >
            {t("開啟服務體驗", "Try the service")}
            <ArrowRight size={18} />
          </Link>
          <Link
            to="/preview"
            search={{ scenario: "serving" }}
            className="fc-button fc-button-outline"
          >
            {t("切換操作情境", "Explore UI scenarios")}
          </Link>
        </div>
      </section>
      <footer className="fc-site-footer">
        <span>FlowCharge · {t("智慧場域服務", "Smart venue services")}</span>
        <div>
          <Link to="/admin" search={{ demo: true }}>
            {t("Demo 管理後台", "Demo console")}
          </Link>
          {!PREVIEW_ONLY && (
            <Link to="/call" search={{ location: "E1" }}>
              {t("正式服務", "Live service")}
            </Link>
          )}
          {!PREVIEW_ONLY && <Link to="/admin">{t("正式管理後台", "Live console")}</Link>}
          <a
            href="https://alanlu01.github.io/smart-carrier-web/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("現有正式版", "Current live site")} ↗
          </a>
        </div>
      </footer>
    </main>
  );
}
