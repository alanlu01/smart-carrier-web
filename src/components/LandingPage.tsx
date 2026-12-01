import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BatteryCharging,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CirclePlay,
  CalendarDays,
  Cpu,
  Globe2,
  Navigation,
  QrCode,
  ShieldCheck,
  Sparkles,
  Smartphone,
  Zap,
} from "lucide-react";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { useLandingMotion } from "@/lib/use-landing-motion";
import { activeVenue } from "@/data/venue";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const asset = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

export function LandingPage() {
  const { language } = useLanguage();
  const { rootRef, visualRef, tiltState, toggleTilt } = useLandingMotion();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  const [videoOpen, setVideoOpen] = useState(false);
  const [tiltHelpOpen, setTiltHelpOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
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
      body: "掃描服務點，讓機器人前往鄰近位置。",
      english: "Scan a service point to request the robot nearby.",
      position: "fc-hotspot-bottom",
    },
  ];
  const stories = [
    {
      icon: BatteryCharging,
      title: "手機快沒電？",
      english: "Running low?",
      body: "選擇借用或歸還，讓機器人前往服務點。",
      en: "Request a power bank or arrange a return at a service point.",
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
  const journey = [
    {
      icon: QrCode,
      title: "掃碼開啟服務",
      en: "Scan to begin",
      body: "掃描場域 QR Code，開啟您所在服務點的網頁。",
      english: "Scan a venue QR code to open the page for your service point.",
    },
    {
      icon: Smartphone,
      title: "選擇您的需求",
      en: "Choose your service",
      body: "租借、歸還或場域導航，從手機選單開始。",
      english: "Choose a rental, a return or indoor guidance on your phone.",
    },
    {
      icon: Bot,
      title: "讓機器人前往",
      en: "Follow its progress",
      body: "確認服務點，從畫面掌握機器人的前往進度。",
      english: "Confirm the service point and follow the robot's progress.",
    },
    {
      icon: CheckCircle2,
      title: "完成服務交接",
      en: "Complete the handoff",
      body: "借還時依指定槽位取放，系統確認後顯示完成。",
      english: "For rentals and returns, use the indicated slot and receive confirmation.",
    },
  ];
  const artifact = activeVenue.snippets.find((item) => item.id === "mao-cauldron");
  const fact = activeVenue.snippets.find((item) => item.id === "stone-pores");
  const discoveries = [
    {
      topic: "artifact" as const,
      icon: BookOpen,
      title: artifact?.title ?? "走近一件文物",
      en: "The story inside the Mao Gong Ding",
      body: artifact?.lines[1] ?? "從器物細節，讀懂歷史裡的故事。",
      english:
        "Around 500 characters of inscription inside this bronze vessel offer clues to its story.",
    },
    {
      topic: "fact" as const,
      icon: Sparkles,
      title: fact?.title ?? "發現一則冷知識",
      en: "How does a stone get pores?",
      body: fact?.lines[0] ?? "換個角度，發現文物的有趣細節。",
      english: "Tiny drilled marks on the Meat-shaped Stone create the effect of pores in skin.",
    },
    {
      topic: "events" as const,
      icon: CalendarDays,
      title: "下一站，走進展覽",
      en: "Find your next exhibition",
      body: "從展覽主題到文化活動，找找下一個想探索的方向。",
      english: "Explore exhibition themes and cultural activities for your next stop.",
    },
  ];
  const faqs = [
    {
      question: "需要下載 App 嗎？",
      en: "Do I need to download an app?",
      answer: "使用手機掃描場域 QR Code，即可透過網頁選擇服務。",
      english: "Scan a venue QR code with your phone to choose a service in your browser.",
    },
    {
      question: "機器人會到哪裡服務？",
      en: "Where will the robot meet me?",
      answer: "依您掃碼所在的服務點安排服務；使用場域導航時，可從選單選擇目的地。",
      english:
        "Service is arranged for the point identified by your QR code. For indoor guidance, choose a destination from the menu.",
    },
    {
      question: "如何租借或歸還行動電源？",
      en: "How do I rent or return a power bank?",
      answer:
        "選擇租借或歸還並依畫面完成申請。機器人抵達後，依畫面指定的槽位與取放指示操作，系統確認後即顯示完成。",
      english:
        "Choose rent or return and follow the on-screen steps. When the robot arrives, use the indicated slot and follow the handling instructions until completion is confirmed.",
    },
    {
      question: "等待服務時可以探索什麼？",
      en: "What can I explore while waiting?",
      answer:
        "服務畫面的場域小故事帶您認識文物與冷知識，也可以從服務首頁的場域知識庫閱讀更多內容與展演資訊。",
      english:
        "Venue stories introduce artifacts and fun facts. Open the knowledge library from the service home screen for more stories and exhibition information.",
    },
    {
      question: "可以切換英文嗎？",
      en: "Can I switch languages?",
      answer: "點選右上角的語言按鈕，即可切換中英文服務介面。",
      english:
        "Use the language button at the top right to switch between Chinese and English service interfaces.",
    },
  ];
  return (
    <main ref={rootRef} className="fc-landing">
      <div className="fc-scroll-progress" aria-hidden="true" />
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
              {t("服務介紹", "Services")}
            </button>
            <Link to="/preview" search={{}} preload={false} className="fc-nav-link">
              {t("操作體驗", "Interactive experience")}
            </Link>
            <Link to="/admin" search={{ demo: false }} className="fc-nav-link">
              {t("管理後台", "Management console")}
            </Link>
            <LanguageToggle light />
          </div>
        </nav>
        <section className="fc-hero">
          <div className="fc-hero-copy" data-hero-reveal>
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
                "從行動電源借還、室內導引，到認識場域的每個故事。掃描服務點，讓服務來找您。",
                "Power bank sharing, indoor guidance and stories worth discovering. Scan a service point and let service come to you.",
              )}
            </p>
            <div className="fc-hero-buttons">
              <Link
                to="/call"
                preload={false}
                search={{ location: "E1", demo: false }}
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
          <div className="fc-hero-product">
            <div ref={visualRef} className="fc-hero-visual" data-hero-reveal>
              <div className="fc-orbit fc-orbit-one" />
              <div className="fc-orbit fc-orbit-two" />
              <div className="fc-hero-glow" />
              <span className="fc-visual-coordinate">FLOWCHARGE / 01</span>
              <div className="fc-robot-stage">
                <div className="fc-robot-float">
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
                </div>
              </div>
              <div className="fc-floor-shadow" />
              {features.map((f, i) => (
                <button
                  key={f.en}
                  type="button"
                  className={`fc-hotspot ${f.position} ${feature === i ? "is-active" : ""}`}
                  onClick={() => setFeature(i)}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "touch") setFeature(i);
                  }}
                  onFocus={() => setFeature(i)}
                  aria-pressed={feature === i}
                >
                  <f.icon size={17} />
                  <span>{t(f.zh, f.en)}</span>
                </button>
              ))}
            </div>
            <div className="fc-motion-controls">
              <button
                type="button"
                onClick={() => void toggleTilt()}
                disabled={tiltState === "requesting"}
                aria-pressed={tiltState === "on" || tiltState === "waiting"}
              >
                <Smartphone size={16} />
                {tiltState === "on" || tiltState === "waiting"
                  ? t("關閉手機傾斜", "Turn off tilt")
                  : tiltState === "requesting"
                    ? t("等待授權", "Requesting permission")
                    : tiltState === "denied"
                      ? t("重新申請傾斜", "Retry tilt permission")
                      : t("啟用手機傾斜", "Enable phone tilt")}
              </button>
              <span className="fc-touch-hint" role="status">
                {tiltState === "on"
                  ? t("傾斜手機，轉動車體", "Tilt your phone to move the robot")
                  : tiltState === "waiting"
                    ? t("請輕輕傾斜手機", "Gently tilt your phone")
                    : tiltState === "denied"
                      ? t(
                          "未授權，可重試或左右拖曳",
                          "Permission declined. Retry or drag sideways.",
                        )
                      : tiltState === "unavailable" || tiltState === "unsupported"
                        ? t("未收到感應，可左右拖曳", "No sensor data. Drag sideways instead.")
                        : t("也可左右拖曳車體", "You can also drag the robot sideways")}
              </span>
              {["denied", "unsupported", "unavailable"].includes(tiltState) && (
                <button
                  type="button"
                  className="fc-tilt-help"
                  onClick={() => {
                    setLinkCopied(false);
                    setTiltHelpOpen(true);
                  }}
                >
                  {t("傾斜開啟說明", "Help with tilt")}
                </button>
              )}
            </div>
            <div className="fc-feature-caption" aria-live="polite" aria-atomic="true">
              <div className="fc-caption-content" key={`${feature}-${language}`}>
                <span>0{feature + 1}</span>
                <p>
                  <strong>{t(features[feature].zh, features[feature].en)}</strong>
                  {t(features[feature].body, features[feature].english)}
                </p>
              </div>
            </div>
          </div>
        </section>
        <div className="fc-hero-ribbon">
          <span>FlowCharge · {t("智慧場域服務", "Smart venue services")}</span>
          <span>
            {t("能源共享・場域導引・知識推廣", "Power sharing · indoor guidance · discovery")}
          </span>
        </div>
      </div>
      <Dialog open={tiltHelpOpen} onOpenChange={setTiltHelpOpen}>
        <DialogContent className="fc-tilt-dialog">
          <DialogTitle>{t("開啟手機與平板傾斜", "Enable phone and tablet tilt")}</DialogTitle>
          <DialogDescription>
            {t(
              "感應授權由瀏覽器管理；拒絕後，重新整理不一定會再次詢問。",
              "Your browser manages sensor permission. Reloading may not show a new prompt after a denial.",
            )}
          </DialogDescription>
          <ol>
            <li>
              {t(
                "從 LINE 等 App 開啟時，請在 App 選單選擇以 Safari 開啟，或複製下方網址到 Safari。",
                "If you opened this page in LINE or another app, use the app menu to open it in Safari, or copy the address below into Safari.",
              )}
            </li>
            <li>
              {t(
                "若 Safari 仍直接拒絕，可先完全關閉 Safari，再重新開啟此頁，按啟用手機傾斜並選擇允許。",
                "If Safari still denies access immediately, try fully closing Safari and reopening this page, then enable tilt and choose Allow.",
              )}
            </li>
            <li>
              {t("您也可以隨時左右拖曳車體。", "You can also drag the robot sideways at any time.")}
            </li>
          </ol>
          <label>
            {t("網站網址", "Website address")}
            <input
              readOnly
              value={typeof window === "undefined" ? "" : window.location.href}
              onFocus={(event) => event.target.select()}
            />
          </label>
          <button
            type="button"
            className="fc-button fc-button-primary"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(window.location.href)
                .then(() => setLinkCopied(true))
                .catch(() => setLinkCopied(false));
            }}
          >
            {linkCopied ? t("已複製連結", "Link copied") : t("複製網站連結", "Copy website link")}
          </button>
        </DialogContent>
      </Dialog>
      <section id="experience" className="fc-section fc-experience">
        <div className="fc-section-title" data-reveal>
          <div>
            <p className="fc-eyebrow">{t("從一個需求開始", "MADE FOR YOUR VISIT")}</p>
            <h2>{t("讓行程，少一點奔波。", "More exploring. Less running around.")}</h2>
          </div>
          <p>
            {t("同一個服務入口，照顧旅途中不同的需要。", "One service point. Every travel need.")}
          </p>
        </div>
        <div className="fc-story-grid">
          {stories.map((s, i) => (
            <article
              className={`fc-story fc-story-${s.color}`}
              key={s.english}
              data-reveal
              style={{ transitionDelay: `${i * 100}ms` }}
            >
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
                <Link to="/call" search={{ location: "E1", demo: false }}>
                  {t("開始體驗", "Explore")}
                  <ChevronRight size={18} />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>
      <section id="journey" className="fc-section fc-journey" aria-labelledby="journey-title">
        <div className="fc-section-title" data-reveal>
          <div>
            <p className="fc-eyebrow">{t("一掃，就開始", "A FEW SIMPLE STEPS")}</p>
            <h2 id="journey-title">
              {t("從掃碼，到服務完成。", "From a scan to a completed service.")}
            </h2>
          </div>
          <p>{t("每個階段，都能從手機掌握。", "Follow every stage on your phone.")}</p>
        </div>
        <div className="fc-journey-layout">
          <figure className="fc-service-phone" data-reveal>
            <div className="fc-phone-speaker" aria-hidden="true" />
            <img
              src={asset(`flowcharge-services-${language === "en" ? "en" : "zh"}.png`)}
              alt={t(
                "FlowCharge 客戶端六大服務選單",
                "The six-service menu in the FlowCharge customer interface",
              )}
              width="330"
              height="341"
              loading="lazy"
            />
            <figcaption>
              {t(
                "選擇需要的服務，接下來交給 FlowCharge。",
                "Choose a service. FlowCharge takes it from here.",
              )}
            </figcaption>
          </figure>
          <ol className="fc-journey-grid">
            {journey.map((step, index) => (
              <li
                className="fc-journey-step"
                key={step.en}
                data-reveal
                style={{ transitionDelay: `${index * 110}ms` }}
              >
                <span className="fc-journey-icon">
                  <step.icon size={25} aria-hidden="true" />
                </span>
                <h3>{t(step.title, step.en)}</h3>
                <p>{t(step.body, step.english)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section id="film" ref={filmRef} className="fc-film-section">
        <div className="fc-section fc-film-layout">
          <div data-reveal>
            <p className="fc-eyebrow">{t("看看它如何運作", "MEET FLOWCHARGE")}</p>
            <h2>
              {t("從網頁上的請求，", "From a tap on your phone")}
              <br />
              {t("到身邊的實體服務。", "to a service beside you.")}
            </h2>
            <p>{t("觀看完整功能介紹。", "Watch the full feature introduction.")}</p>
            <div className="fc-film-facts">
              <span>
                <Check size={17} />
                {t("實機專案介紹", "Project introduction")}
              </span>
              <span>
                <Check size={17} />
                {t("服務流程一覽", "Service walkthrough")}
              </span>
            </div>
          </div>
          <div className="fc-video-frame" data-reveal>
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
                  <span>{t("完整功能介紹", "FEATURE INTRODUCTION")}</span>
                </span>
              </button>
            )}
          </div>
        </div>
      </section>
      <section id="discovery" className="fc-section fc-discovery" aria-labelledby="discovery-title">
        <div className="fc-section-title" data-reveal>
          <div>
            <p className="fc-eyebrow">
              {t("在故宮，多一點發現", "DISCOVER THE NATIONAL PALACE MUSEUM")}
            </p>
            <h2 id="discovery-title">
              {t("補電片刻，也能探索故宮。", "A little charge. A little discovery.")}
            </h2>
          </div>
          <p>
            {t(
              "一段故事、一個細節，讓行程多一份收穫。",
              "Stories and small details to enrich your visit.",
            )}
          </p>
        </div>
        <div className="fc-discovery-grid">
          {discoveries.map((item, index) => (
            <article
              className={`fc-discovery-card fc-discovery-${item.topic}`}
              key={item.topic}
              data-reveal
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div className="fc-discovery-label">
                <item.icon size={22} aria-hidden="true" />
                {t(activeVenue.labels[item.topic].zh, activeVenue.labels[item.topic].en)}
              </div>
              <h3>{t(item.title, item.en)}</h3>
              <p>{t(item.body, item.english)}</p>
              <Link to="/knowledge" search={{ topic: item.topic }} className="fc-discovery-link">
                {t(
                  item.topic === "events"
                    ? "查看展演資訊"
                    : item.topic === "artifact"
                      ? "探索文物介紹"
                      : "閱讀更多冷知識",
                  item.topic === "events"
                    ? "Explore what's on"
                    : item.topic === "artifact"
                      ? "Explore the collections"
                      : "Discover more fun facts",
                )}
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
              <span className="fc-discovery-source">
                {t("資料來源：國立故宮博物院", "Source: National Palace Museum")}
              </span>
            </article>
          ))}
        </div>
      </section>
      <section className="fc-section fc-confidence">
        <div className="fc-section-title" data-reveal>
          <div>
            <p className="fc-eyebrow">{t("服務背後的設計", "DESIGNED TO WORK TOGETHER")}</p>
            <h2>{t("每一步，都有確認。", "A service built on confirmation.")}</h2>
          </div>
        </div>
        <div className="fc-confidence-grid">
          <article data-reveal>
            <ShieldCheck size={25} />
            <h3>{t("取放後，再確認完成", "Confirm before completing")}</h3>
            <p>{t("以槽位感測驗證實際取放結果。", "Slot sensing verifies physical handling.")}</p>
          </article>
          <article data-reveal>
            <Bot size={25} />
            <h3>{t("感知環境，再前往", "Sense, then navigate")}</h3>
            <p>
              {t(
                "結合雷達、影像與分層控制支援室內移動。",
                "LiDAR, vision and layered control support indoor movement.",
              )}
            </p>
          </article>
          <article data-reveal>
            <Globe2 size={25} />
            <h3>{t("換個場域，延伸服務", "Adapt to another venue")}</h3>
            <p>
              {t(
                "結合場域地圖、服務點與專屬內容，提供對應服務。",
                "Venue maps, service points and dedicated content bring services to each space.",
              )}
            </p>
          </article>
        </div>
      </section>
      <section id="faq" className="fc-section fc-faq" aria-labelledby="faq-title">
        <div className="fc-faq-intro" data-reveal>
          <p className="fc-eyebrow">{t("開始之前，先了解", "GOOD TO KNOW")}</p>
          <h2 id="faq-title">{t("您可能想知道。", "A few things you might ask.")}</h2>
          <p>
            {t(
              "從第一次掃碼，到完成服務，答案都在這裡。",
              "From your first scan to a completed service, start here.",
            )}
          </p>
        </div>
        <div className="fc-faq-list">
          {faqs.map((faq) => (
            <details key={faq.en} className="fc-faq-item" data-reveal>
              <summary>
                {t(faq.question, faq.en)}
                <ChevronDown size={20} aria-hidden="true" />
              </summary>
              <p>{t(faq.answer, faq.english)}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="fc-final-cta" data-reveal>
        <div>
          <p className="fc-eyebrow">{t("準備好體驗了嗎", "YOUR TURN")}</p>
          <h2>{t("從您的手機開始。", "Start with your phone.")}</h2>
          <p>
            {t(
              "選擇需要的服務，或體驗不同階段的操作。",
              "Choose a service or explore the different stages of an interaction.",
            )}
          </p>
        </div>
        <div>
          <Link
            to="/call"
            search={{ location: "E1", demo: false }}
            className="fc-button fc-button-primary"
          >
            {t("前往體驗服務", "Go to the service")}
            <ArrowRight size={18} />
          </Link>
          <Link to="/preview" search={{}} preload={false} className="fc-button fc-button-outline">
            {t("操作體驗", "Interactive experience")}
          </Link>
        </div>
      </section>
      <footer className="fc-site-footer" data-reveal>
        <span>FlowCharge · {t("智慧場域服務", "Smart venue services")}</span>
        <div className="fc-console-links">
          <Link to="/admin" search={{ demo: true }}>
            {t("體驗後台", "Experience console")}
          </Link>
          <Link to="/admin" search={{ demo: false }}>
            {t("管理後台", "Management console")}
          </Link>
        </div>
      </footer>
    </main>
  );
}
