import { customerDemoMode, storageKey } from "@/lib/preview";
import { TaskPanel } from "@/components/TaskPanel";
import { DemoControls } from "@/components/DemoControls";
import { demoProgress, selectDemoScenario } from "@/lib/demo-scenarios";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  ApiError,
  cancelOrder,
  createOrder,
  getOrder,
  getRobotStatus,
  listLocations,
  subscribeToOrder,
  type ApiLocation,
  type ApiRobotSlotStatus,
  type ApiRobotStatus,
  type ApiTask,
  type TaskType,
} from "@/lib/api";
import {
  deadlineSeconds,
  isTerminal,
  powerBankAction,
  slotChargeLabel,
  taskProgressLabel,
  usableSlot,
} from "@/lib/live-state";
import { pollOrder } from "@/lib/order-polling";
import { LanguageToggle, tr, useLanguage } from "@/lib/i18n";
import { VenueKnowledge } from "@/components/venue/VenueKnowledge";
import { VenueKnowledgeEntry } from "@/components/venue/VenueKnowledgeEntry";
import { VenueTicker } from "@/components/venue/VenueTicker";
import { activeVenue } from "@/data/venue";
import { pauseVenueContent } from "@/lib/venue-content";
import {
  advanceDemoTask,
  cancelDemoTask,
  createDemoTask,
  getDemoLocation,
  getDemoState,
  subscribeDemoState,
  type DemoState,
  type DemoTask,
} from "@/lib/demo-mode";
import {
  Bot,
  CheckCircle2,
  Loader2,
  MapPin,
  ArrowLeft,
  BatteryFull,
  BatteryMedium,
  BatteryLow,
  Coffee,
  Cookie,
  Navigation,
  MessageCircle,
  Plus,
  Minus,
  X,
  Send,
  ShoppingCart,
  BatteryCharging,
  PackageOpen,
  ChevronRight,
  Zap,
  PhoneCall,
  Search,
  CreditCard,
  Smartphone,
  QrCode,
  Clock,
  Sparkles,
  Trash2,
  ArrowRight,
  Wallet,
  AlertTriangle,
} from "lucide-react";

const searchSchema = z.object({
  location: z.string().optional(),
  scenario: z.string().optional(),
  scenarioKind: z.enum(["return", "powerbank"]).optional(),
  demo: z.preprocess((value) => value === true || value === "true", z.boolean()).optional(),
  tourism: z.preprocess((value) => value === true || value === "true", z.boolean()).optional(),
  knowledge: z.preprocess((value) => value === true || value === "true", z.boolean()).optional(),
  topic: z.enum(["events", "artifact", "fact"]).optional(),
});

export const Route = createFileRoute("/call")({
  validateSearch: searchSchema,
  component: CallPage,
  head: () => ({
    meta: [
      { title: "FlowCharge — 智慧場域服務" },
      { name: "description", content: "租借行動電源、購買飲料零食、場域導航與 AI 客服。" },
      { name: "robots", content: "noindex" },
    ],
  }),
});

type Location = Pick<ApiLocation, "code" | "name" | "description"> &
  Partial<Pick<ApiLocation, "floor" | "x" | "y" | "yaw">>;
type Task = Pick<ApiTask, "id" | "status" | "location_code" | "created_at"> &
  Partial<
    Pick<
      ApiTask,
      | "progress_state"
      | "progress_message"
      | "expected_slot"
      | "changed_slot"
      | "changed_slots"
      | "action_ready"
      | "unverified_slots"
      | "action_deadline"
      | "progress_event_id"
      | "progress_updated_at"
      | "result_note"
      | "warning"
      | "cancel_requested_at"
    >
  >;

type PowerBank = { id: string } & (
  | { battery: number; slot?: undefined; chargeLabel?: undefined }
  | { slot: number; chargeLabel: string; battery?: undefined }
);
type ShopItem = {
  id: string;
  name: string;
  price: number;
  emoji: string;
  category: "drink" | "snack";
  stock: number;
  desc: string;
  temp?: "cold" | "room";
};
type Plan = {
  id: string;
  label: string;
  hours: number | "day";
  price: number;
  tag?: string;
  hint: string;
};

const PLANS: Plan[] = [
  { id: "p1", label: "1 小時方案", hours: 1, price: 20, hint: "臨時充電、短暫外出" },
  { id: "p3", label: "3 小時方案", hours: 3, price: 50, tag: "熱門", hint: "看場電影或吃頓飯" },
  { id: "pd", label: "當日方案", hours: "day", price: 100, tag: "最划算", hint: "一整天無限使用" },
];
const DEPOSIT = 300;

const SHOP: ShopItem[] = [
  {
    id: "d1",
    category: "drink",
    name: "可口可樂",
    price: 25,
    emoji: "🥤",
    stock: 8,
    desc: "330ml 冷藏罐裝",
    temp: "cold",
  },
  {
    id: "d2",
    category: "drink",
    name: "礦泉水",
    price: 20,
    emoji: "💧",
    stock: 12,
    desc: "600ml 純淨水",
    temp: "cold",
  },
  {
    id: "d3",
    category: "drink",
    name: "美式咖啡",
    price: 45,
    emoji: "☕",
    stock: 5,
    desc: "現煮 350ml",
    temp: "cold",
  },
  {
    id: "d4",
    category: "drink",
    name: "檸檬紅茶",
    price: 30,
    emoji: "🍵",
    stock: 0,
    desc: "500ml 冷飲",
    temp: "cold",
  },
  {
    id: "s1",
    category: "snack",
    name: "洋芋片",
    price: 40,
    emoji: "🍟",
    stock: 6,
    desc: "原味厚切 60g",
  },
  {
    id: "s2",
    category: "snack",
    name: "巧克力",
    price: 35,
    emoji: "🍫",
    stock: 10,
    desc: "牛奶巧克力 40g",
  },
  {
    id: "s3",
    category: "snack",
    name: "夾心餅乾",
    price: 30,
    emoji: "🍪",
    stock: 4,
    desc: "香草夾心 8 入",
  },
  {
    id: "s4",
    category: "snack",
    name: "口香糖",
    price: 25,
    emoji: "🍬",
    stock: 15,
    desc: "薄荷 12 粒",
  },
];

const NAV_TAGS = [
  "洗手間",
  "電梯",
  "手扶梯",
  "出口",
  "服務台",
  "美食街",
  "停車場",
  "ATM",
  "育嬰室",
  "無障礙設施",
];
const QUICK_Q = [
  "商場幾點關門？",
  "洗手間在哪裡？",
  "有哪些餐廳？",
  "最近有什麼活動？",
  "行動電源如何租借？",
  "停車場怎麼走？",
];
const PAYMENTS = [
  { id: "linepay", label: "LINE Pay", icon: Smartphone, color: "hsl(140 70% 45%)" },
  { id: "applepay", label: "Apple Pay", icon: Smartphone, color: "hsl(0 0% 15%)" },
  { id: "googlepay", label: "Google Pay", icon: Smartphone, color: "hsl(220 90% 55%)" },
  { id: "credit", label: "信用卡", icon: CreditCard, color: "hsl(214 95% 55%)" },
  { id: "easycard", label: "悠遊卡", icon: Wallet, color: "hsl(190 85% 45%)" },
  { id: "ipass", label: "一卡通", icon: Wallet, color: "hsl(30 95% 55%)" },
];

type View = "home" | "powerbank" | "return" | "shop" | "nav" | "ai" | "callbot";

// Rich task descriptor -- combines DB task with client-side simulated stage
type RichTask = {
  db: Task;
  kind: "powerbank" | "return" | "shop" | "nav" | "callbot";
  summary: string;
  demo?: boolean;
  demoTaskId?: string;
  extras?: {
    powerBankId?: string;
    plan?: Plan;
    orderNo?: string;
    total?: number;
    destName?: string;
    destCode?: string;
    quantity?: number;
  };
};
type SimStage = "pending" | "assigned" | "moving" | "arrived" | "serving" | "completed";
const STAGES: { key: SimStage; label: string; hint: string }[] = [
  { key: "pending", label: "已送出需求", hint: "任務已建立" },
  { key: "assigned", label: "已分配機器人", hint: "FlowBot #01 接單" },
  { key: "moving", label: "機器人前往中", hint: "預估 1~2 分鐘抵達" },
  { key: "arrived", label: "機器人已抵達", hint: "請留意周遭" },
  { key: "serving", label: "服務進行中", hint: "請領取物品" },
  { key: "completed", label: "任務完成", hint: "祝您有愉快的體驗" },
];

function CallPage() {
  const { demo } = Route.useSearch();
  return <CustomerPage key={customerDemoMode(demo) ? "demo" : "live"} />;
}

function demoRich(task: DemoTask, previous?: RichTask | null): RichTask {
  return {
    db: {
      ...demoProgress(task),
      expected_slot: task.scenario ? (task.expectedSlot ?? 1) : (previous?.db.expected_slot ?? 1),
    },
    kind: task.kind,
    summary: task.summary,
    demo: true,
    demoTaskId: task.id,
    extras: { ...previous?.extras, orderNo: task.orderNo, powerBankId: task.powerBankId },
  };
}

function CustomerPage() {
  useLanguage();
  const {
    location: locCode,
    demo: demoSearch,
    tourism: legacyTourism,
    knowledge,
    topic,
    scenario,
    scenarioKind = "return",
  } = Route.useSearch();
  const effectiveDemo = customerDemoMode(demoSearch);
  const knowledgeOpen = Boolean(knowledge || legacyTourism);
  const navigate = Route.useNavigate();
  const openKnowledge = (open: boolean, nextTopic?: "events" | "artifact" | "fact") =>
    void navigate({
      search: (previous) => ({
        ...previous,
        tourism: undefined,
        knowledge: open ? true : undefined,
        topic: open ? nextTopic : undefined,
      }),
    });
  const [loc, setLoc] = useState<Location | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [rich, setRich] = useState<RichTask | null>(() => {
    if (effectiveDemo) return null;
    try {
      const saved = JSON.parse(
        sessionStorage.getItem(storageKey("carrier-active-order")) ?? "null",
      ) as RichTask | null;
      return saved?.db?.id && !saved.demo ? saved : null;
    } catch {
      return null;
    }
  });
  const scenarioTaskId = useRef<string | null>(null);
  const [scenarioVersion, setScenarioVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View>("home");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [allLocations, setAllLocations] = useState<Location[]>([]);
  const [aiOpen, setAiOpen] = useState(false);
  const demoMode = Boolean(effectiveDemo);
  const [demoState, setDemoState] = useState<DemoState | null>(null);
  const [robotStatus, setRobotStatus] = useState<ApiRobotStatus | null>(null);
  const [robotStatusUnavailable, setRobotStatusUnavailable] = useState(false);
  const [taskConnectionLost, setTaskConnectionLost] = useState(false);
  const [syncedTaskId, setSyncedTaskId] = useState<string | null>(null);
  const knowledgePaused = pauseVenueContent(rich?.db ?? null);
  const showVenueTicker =
    (!knowledgeOpen || Boolean(rich)) &&
    (rich
      ? ["powerbank", "return", "nav", "callbot"].includes(rich.kind)
      : ["powerbank", "return", "nav", "callbot"].includes(view));

  useEffect(() => {
    if (demoMode) return;
    try {
      if (rich && !rich.demo)
        sessionStorage.setItem(storageKey("carrier-active-order"), JSON.stringify(rich));
      else sessionStorage.removeItem(storageKey("carrier-active-order"));
    } catch {
      /* Polling remains available when browser storage is blocked. */
    }
  }, [rich, demoMode]);

  useEffect(() => {
    setLoc(null);
    setAllLocations([]);
    setLocError(null);
    if (!locCode) {
      setLocError(tr("網址缺少 location 參數，請重新掃描 QR Code。"));
      return;
    }
    let active = true;
    const loadLocalLocation = () => {
      const local = getDemoLocation(locCode);
      if (!active) return;
      if (local) {
        setLoc(local);
        setLocError(null);
      } else {
        setLocError(tr(`找不到地點代碼「${locCode}」`));
      }
    };
    if (effectiveDemo) {
      loadLocalLocation();
      return () => {
        active = false;
      };
    }
    void (async () => {
      try {
        const locations = await listLocations();
        if (!active) return;
        const location = locations.find((item) => item.code === locCode.toUpperCase());
        setAllLocations(locations);
        if (!location) setLocError(tr(`找不到地點代碼「${locCode}」`));
        else {
          setLoc(location);
          setLocError(null);
        }
      } catch {
        if (!active) return;
        setLocError(tr("服務暫時無法連線，請稍後再試。"));
      }
    })();
    return () => {
      active = false;
    };
  }, [locCode, effectiveDemo]);

  useEffect(() => {
    if (!demoMode) return;
    const refresh = () => {
      const next = getDemoState();
      setDemoState(next);
      setAllLocations(next.locations);
      if (!next.tasks.length) setView("home");
      setRich((current) => {
        if (!current?.demoTaskId) return current;
        const task = next.tasks.find((item) => item.id === current.demoTaskId);
        return task ? demoRich(task, current) : null;
      });
    };
    refresh();
    return subscribeDemoState(refresh);
  }, [demoMode]);

  useEffect(() => {
    if (!demoMode || !scenario || !loc) return;
    const task = selectDemoScenario(scenarioTaskId.current, scenario, scenarioKind, loc.code);
    if (task) {
      scenarioTaskId.current = task.id;
      setRich(demoRich(task));
    }
  }, [demoMode, scenario, scenarioKind, loc, scenarioVersion]);

  useEffect(() => {
    if (!demoMode || !demoState || !scenarioTaskId.current) return;
    if (!getDemoState().tasks.some((task) => task.id === scenarioTaskId.current)) {
      scenarioTaskId.current = null;
      if (scenario) void navigate({ search: (previous) => ({ ...previous, scenario: undefined }) });
    }
  }, [demoMode, demoState, scenario, navigate]);

  useEffect(() => {
    if (demoMode) {
      setRobotStatus(null);
      setRobotStatusUnavailable(false);
      return;
    }
    let active = true;
    const refresh = async () => {
      try {
        const status = await getRobotStatus("R1");
        if (!active) return;
        setRobotStatus(status);
        setRobotStatusUnavailable(false);
      } catch {
        if (!active) return;
        setRobotStatusUnavailable(true);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [demoMode]);

  const liveTaskId = rich && !rich.demo ? rich.db.id : null;
  const liveTaskFinished = Boolean(liveTaskId && rich && isTerminal(rich.db.status));
  useEffect(() => {
    if (!liveTaskId) {
      setTaskConnectionLost(false);
      return;
    }
    if (liveTaskFinished) return;
    const onTask = (task: ApiTask) => {
      setRich((current) => (current?.db.id === liveTaskId ? { ...current, db: task } : current));
      setSyncedTaskId(liveTaskId);
      setTaskConnectionLost(false);
    };
    const onError = () => setTaskConnectionLost(true);
    const startPolling = () =>
      pollOrder({ fetchOrder: (signal) => getOrder(liveTaskId, signal), onTask, onError });
    if (typeof EventSource === "undefined") return startPolling();
    let stopPolling: (() => void) | undefined;
    const closeStream = subscribeToOrder(liveTaskId, onTask, () => {
      onError();
      stopPolling ??= startPolling();
    });
    return () => {
      closeStream();
      stopPolling?.();
    };
  }, [liveTaskId, liveTaskFinished]);

  async function createTask(kind: RichTask["kind"], summary: string, extras?: RichTask["extras"]) {
    if (!loc || locError || busy || (rich && !isTerminal(rich.db.status))) return;
    if (
      !demoMode &&
      ((kind === "powerbank" && !availableBanks.some((bank) => bank.id === extras?.powerBankId)) ||
        (kind === "return" && emptySlots < 1))
    ) {
      alert(tr("目前沒有符合條件的槽位，請稍後再試。"));
      return;
    }
    setBusy(true);
    if (demoMode) {
      const demoTask = createDemoTask({
        kind,
        summary,
        locationCode: loc.code,
        powerBankId: extras?.powerBankId,
        quantity: extras?.quantity,
      });
      setBusy(false);
      setRich({
        db: {
          id: demoTask.id,
          status: "pending",
          location_code: demoTask.locationCode,
          created_at: demoTask.createdAt,
          expected_slot:
            kind === "return"
              ? (demoState?.slots.findIndex((slot) => slot.status === "empty") ?? -1) + 1 || null
              : kind === "powerbank"
                ? (demoState?.slots.findIndex((slot) => slot.id === extras?.powerBankId) ?? -1) +
                    1 || null
                : null,
        },
        kind,
        summary,
        demo: true,
        demoTaskId: demoTask.id,
        extras: { orderNo: demoTask.orderNo, ...extras },
      });
      setCart({});
      return;
    }
    const taskType: Record<RichTask["kind"], TaskType> = {
      powerbank: "borrow",
      return: "return",
      shop: "delivery",
      nav: "navigation",
      callbot: "callbot",
    };
    try {
      const data = await createOrder({
        location_code: kind === "nav" ? (extras?.destCode ?? loc.code) : loc.code,
        task_type: taskType[kind],
        note: summary,
        power_bank_id: kind === "powerbank" ? extras?.powerBankId : undefined,
        quantity: 1,
      });
      setRich({
        db: data,
        kind,
        summary,
        extras: { orderNo: data.id.slice(0, 8).toUpperCase(), ...extras },
      });
      setCart({});
    } catch {
      alert(tr("呼叫失敗，請再試一次"));
    } finally {
      setBusy(false);
    }
  }

  async function cancelTask() {
    if (!rich) return;
    if (rich.demo && rich.demoTaskId) cancelDemoTask(rich.demoTaskId);
    else {
      try {
        await cancelOrder(rich.db.id);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          try {
            const task = await getOrder(rich.db.id);
            setRich((current) => (current ? { ...current, db: task } : current));
          } catch {
            // Keep the current task visible if the follow-up status refresh also fails.
          }
        }
        alert(tr("任務已開始或無法取消，請重新確認狀態。"));
        return;
      }
    }
    setRich(null);
    setView("home");
  }

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, q]) => q > 0)
        .map(([id, q]) => ({ item: SHOP.find((x) => x.id === id)!, qty: q }))
        .filter((x) => x.item),
    [cart],
  );
  const cartTotal = cartItems.reduce((s, { item, qty }) => s + item.price * qty, 0);
  const cartCount = cartItems.reduce((s, x) => s + x.qty, 0);
  const liveSlotsHealthy = Boolean(robotStatus?.online && !robotStatusUnavailable);
  const availableBanks =
    demoMode && demoState
      ? demoState.slots
          .filter((slot) => slot.status === "available")
          .map((slot) => ({ id: slot.id, battery: slot.battery }))
      : liveSlotsHealthy
        ? robotStatus!.slots
            .filter(
              (slot): slot is ApiRobotSlotStatus & { bank_id: string } =>
                usableSlot(slot) &&
                (slot.status === "ready" || slot.status === "full") &&
                slot.bank_id !== null,
            )
            .map((slot) => ({
              id: slot.bank_id,
              slot: slot.slot,
              chargeLabel: slotChargeLabel(slot),
            }))
        : [];
  const emptySlots =
    demoMode && demoState
      ? demoState.slots.filter((slot) => slot.status === "empty").length
      : liveSlotsHealthy
        ? robotStatus!.slots.filter((slot) => usableSlot(slot) && slot.status === "empty").length
        : 0;
  const robotStateText = demoMode
    ? (demoState?.robot.lastEvent ?? "服務狀態載入中")
    : robotStatusUnavailable
      ? "服務暫時無法連線"
      : !robotStatus
        ? "服務狀態載入中"
        : !robotStatus.online
          ? "機器人離線"
          : !liveSlotsHealthy
            ? "槽位感測異常"
            : ["dispatching", "navigation", "navigating"].includes(robotStatus.mode)
              ? "機器人執行任務中"
              : "機器人待命中";
  const robotStateHealthy = demoMode || (Boolean(robotStatus?.online) && liveSlotsHealthy);

  return (
    <div
      data-mode={demoMode ? "demo" : "live"}
      className={`fc-service-page ${rich ? "fc-has-task" : ""} ${view === "home" && !rich && !knowledgeOpen ? "fc-is-home" : ""} min-h-screen bg-[hsl(220_20%_97%)] text-foreground`}
    >
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[420px]"
        style={{
          background:
            "linear-gradient(160deg, hsl(214 95% 55%) 0%, hsl(190 85% 50%) 55%, transparent 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed left-1/2 top-40 z-0 h-72 w-72 -translate-x-1/2 rounded-full opacity-30 blur-3xl"
        style={{ background: "hsl(275 85% 65%)" }}
      />

      <div className="fc-service-shell relative z-10 mx-auto max-w-md">
        {/* Top bar */}
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <Zap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-[10px] uppercase tracking-[0.2em] opacity-80">FlowCharge</div>
              <div className="text-sm font-bold">{tr("智慧場域服務")}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle light />
          </div>
        </div>

        <div className="fc-compact-location">
          <span>
            <MapPin size={18} /> {loc ? `${loc.code} ${tr(loc.name)}` : locError || tr("定位中...")}
          </span>
          <span className="fc-connection">
            <i className={robotStateHealthy ? "is-online" : ""} />
            {rich ? tr("任務追蹤") : tr(robotStateHealthy ? "服務可用" : robotStateText)}
          </span>
        </div>
        {!rich && loc && (
          <div className="fc-availability" aria-label={tr("設備狀態")}>
            <div className="fc-stat fc-stat-rent" data-testid="availability-rent">
              <BatteryCharging size={22} />
              <span>
                <small>{tr("可租借")}</small>
                <b className={availableBanks.length === 0 ? "is-empty" : undefined}>
                  {availableBanks.length}
                </b>
              </span>
            </div>
            <div className="fc-stat fc-stat-return" data-testid="availability-return">
              <PackageOpen size={22} />
              <span>
                <small>{tr("可歸還槽")}</small>
                <b className={emptySlots === 0 ? "is-empty" : undefined}>{emptySlots}</b>
              </span>
            </div>
          </div>
        )}

        {/* Main card */}
        <div
          className={`fc-main-card ${rich ? "fc-tracker-card" : !knowledgeOpen && ["powerbank", "return"].includes(view) ? "fc-flow-card" : ""}`}
        >
          {rich ? (
            <TaskTracker
              key={rich.db.id}
              rich={rich}
              loc={loc!}
              connectionLost={
                taskConnectionLost ||
                (demoMode &&
                  demoState?.tasks.find((task) => task.id === rich.demoTaskId)?.scenario ===
                    "offline")
              }
              progressSynced={demoMode || syncedTaskId === rich.db.id}
              onCancel={cancelTask}
              onDone={() => {
                setRich(null);
                setView("home");
                if (demoMode)
                  void navigate({ search: (previous) => ({ ...previous, scenario: undefined }) });
              }}
            />
          ) : knowledgeOpen ? (
            <VenueKnowledge
              key={topic}
              venue={activeVenue}
              initialTab={topic}
              onBack={() => openKnowledge(false)}
            />
          ) : !demoMode && locError ? (
            <div role="alert" className="fc-service-error">
              <p>{locError}</p>
              <a
                className="fc-button fc-button-primary"
                href={`https://alanlu01.github.io/smart-carrier-web/#/call?location=${encodeURIComponent(locCode ?? "E1")}`}
              >
                {tr("開啟正式服務")}
              </a>
            </div>
          ) : view === "home" ? (
            <HomeCards
              onOpen={setView}
              onOpenAI={() => {
                setView("ai");
                setAiOpen(true);
              }}
            />
          ) : (
            <>
              <button
                onClick={() => setView("home")}
                className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> {tr("返回首頁")}
              </button>
              {view === "powerbank" && loc && (
                <PowerBankFlow
                  busy={busy}
                  banks={availableBanks}
                  onRent={(pb, plan) =>
                    createTask(
                      "powerbank",
                      `租借 ${pb.id}（${pb.chargeLabel ?? `電量 ${pb.battery}%`}）· ${plan.label} NT$${plan.price}`,
                      { powerBankId: pb.id, plan, total: plan.price + DEPOSIT },
                    )
                  }
                />
              )}
              {view === "return" && loc && (
                <ReturnPanel
                  emptySlots={emptySlots}
                  busy={busy}
                  onReturn={() => createTask("return", "使用者歸還行動電源")}
                />
              )}
              {view === "shop" && loc && <ShopPanel cart={cart} setCart={setCart} />}
              {view === "nav" && loc && (
                <NavPanel
                  locations={allLocations}
                  currentCode={loc.code}
                  busy={busy}
                  onGo={(dest) =>
                    createTask("nav", `帶路至 ${dest.name}（${dest.code}）`, {
                      destName: dest.name,
                      destCode: dest.code,
                    })
                  }
                />
              )}
              {view === "callbot" && loc && (
                <CallBotPanel
                  busy={busy}
                  onCall={(purpose, note) =>
                    createTask("callbot", `${purpose}${note ? ` · ${note}` : ""}`)
                  }
                />
              )}
              {view === "ai" && (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  <MessageCircle className="mx-auto mb-3 h-10 w-10 text-[hsl(275_85%_60%)]" />
                  <button
                    onClick={() => setAiOpen(true)}
                    className="rounded-xl bg-[hsl(275_85%_60%)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-500/30"
                  >
                    {tr("開啟 AI 客服對話")}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        {showVenueTicker && !rich && (
          <VenueTicker venue={activeVenue} priorityPaused={knowledgePaused} />
        )}
        {showVenueTicker && rich && !knowledgePaused && (
          <VenueTicker venue={activeVenue} priorityPaused={false} />
        )}
        {!rich && !knowledgeOpen && view === "home" && (
          <div className="fc-knowledge-card">
            <VenueKnowledgeEntry
              venue={activeVenue}
              onOpen={(selected) => openKnowledge(true, selected)}
            />
          </div>
        )}
        {demoMode && (
          <DemoControls
            kind={scenarioKind}
            scenario={rich?.db.progress_state ? scenario : undefined}
            onKind={(kind) =>
              void navigate({ search: (previous) => ({ ...previous, scenarioKind: kind }) })
            }
            onScenario={(selected) => {
              if (selected === scenario) setScenarioVersion((n) => n + 1);
              else void navigate({ search: (previous) => ({ ...previous, scenario: selected }) });
            }}
            onResetTimer={() => setScenarioVersion((n) => n + 1)}
            onHome={() => {
              setRich(null);
              setView("home");
              void navigate({ search: (previous) => ({ ...previous, scenario: undefined }) });
            }}
          />
        )}
      </div>

      {/* Sticky cart bar */}
      {loc && !rich && !knowledgeOpen && view === "shop" && cartCount > 0 && (
        <CartBar
          count={cartCount}
          total={cartTotal}
          items={cartItems}
          onSetCart={setCart}
          busy={busy}
          onCheckout={(total) =>
            createTask(
              "shop",
              `${cartItems.map((x) => `${x.item.name}x${x.qty}`).join("、")} · 共 NT$${total}`,
              { total },
            )
          }
        />
      )}

      {aiOpen && (
        <AIChatModal
          availableCount={availableBanks.length}
          onClose={() => setAiOpen(false)}
          onCallService={() => {
            setAiOpen(false);
            setView("callbot");
          }}
        />
      )}
    </div>
  );
}

/* ============= Home ============= */
function HomeCards({ onOpen, onOpenAI }: { onOpen: (v: View) => void; onOpenAI: () => void }) {
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  const services = [
    {
      id: "powerbank",
      icon: BatteryCharging,
      title: "租借行動電源",
      en: "Rent a power bank",
      description: "隨時補充電力",
      english: "Power for your visit",
      tint: "indigo",
    },
    {
      id: "return",
      icon: PackageOpen,
      title: "歸還行動電源",
      en: "Return power bank",
      description: "讓機器人來收取",
      english: "Arrange a collection",
      tint: "orange",
    },
    {
      id: "nav",
      icon: Navigation,
      title: "場域導航",
      en: "Indoor guidance",
      description: "前往您的目的地",
      english: "Find your destination",
      tint: "teal",
    },
    {
      id: "callbot",
      icon: PhoneCall,
      title: "呼叫 FlowCharge",
      en: "Call FlowCharge",
      description: "前往鄰近服務點",
      english: "Meet at a service point",
      tint: "blue",
    },
    {
      id: "shop",
      icon: Coffee,
      title: "飲料與零食",
      en: "Drinks & snacks",
      description: "選購飲品與點心",
      english: "Choose a refreshment",
      tint: "amber",
    },
    {
      id: "ai",
      icon: MessageCircle,
      title: "AI 智慧客服",
      en: "Service assistant",
      description: "服務問題與協助",
      english: "Questions & assistance",
      tint: "purple",
    },
  ];
  return (
    <div className="fc-home-services">
      <h1>{t("您好，需要什麼服務？", "How can we help?")}</h1>
      <p className="fc-home-intro">
        {t("選擇服務，接下來交給 FlowCharge。", "Choose a service. FlowCharge takes it from here.")}
      </p>
      <div className="fc-service-grid">
        {services.map((service) => (
          <button
            key={service.id}
            type="button"
            className={`fc-service-tile fc-tile-${service.tint}`}
            onClick={() => (service.id === "ai" ? onOpenAI() : onOpen(service.id as View))}
          >
            <span className="fc-service-icon" aria-hidden="true">
              <service.icon size={22} />
            </span>
            <strong>{t(service.title, service.en)}</strong>
            <span className="fc-service-description">
              {t(service.description, service.english)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FeatureCard({
  onClick,
  icon: Icon,
  title,
  desc,
  tint,
  badge,
  disabled,
}: {
  onClick: () => void;
  icon: typeof Coffee;
  title: string;
  desc: string;
  tint: string;
  badge?: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      aria-disabled={disabled}
      className={`group relative flex flex-col items-start gap-2 rounded-2xl border border-border bg-white p-4 text-left transition active:scale-[0.98] ${
        disabled ? "cursor-not-allowed opacity-60" : "hover:border-transparent hover:shadow-md"
      }`}
    >
      {badge && (
        <span className="absolute right-2 top-2 rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
          {tr(badge)}
        </span>
      )}
      <div
        className="flex h-11 w-11 items-center justify-center rounded-xl"
        style={{ background: `color-mix(in oklab, ${tint} 12%, transparent)`, color: tint }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="text-sm font-bold">{tr(title)}</div>
      <div className="-mt-1 text-[11px] text-muted-foreground">{tr(desc)}</div>
    </button>
  );
}

/* ============= Power Bank Rent Flow ============= */
type PBStep = "info" | "plan" | "pick" | "pay";
function PowerBankFlow({
  busy,
  banks,
  onRent,
}: {
  busy: boolean;
  banks: PowerBank[];
  onRent: (pb: PowerBank, plan: Plan) => void;
}) {
  const [step, setStep] = useState<PBStep>("info");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [pb, setPb] = useState<PowerBank | null>(null);

  if (step === "info") {
    return (
      <div key="info" className="fc-flow-step">
        <div className="flex items-center gap-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(238_82%_60%)]/12 text-[hsl(238_82%_60%)]">
            <BatteryCharging className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">{tr("租借行動電源")}</h2>
            <p className="text-[11px] text-muted-foreground">
              {tr("目前 {{count}} 顆可租借", { count: banks.length })}
            </p>
          </div>
        </div>
        <dl className="fc-rental-spec mt-4 grid grid-cols-2 gap-2 text-xs">
          <SpecCell k="電池容量" v="10,000 mAh" />
          <SpecCell k="輸出" v="18W 快充" />
          <SpecCell k="接頭" v="USB-C · Lightning · Micro USB" />
          <SpecCell k="租借費用" v="NT$ 20 / 小時起" />
          <SpecCell k="當日上限" v="NT$ 100 / 日" />
          <SpecCell k="押金" v={tr("NT$ {{amount}}（歸還退還）", { amount: DEPOSIT })} />
        </dl>
        <div className="mt-3 rounded-xl bg-[hsl(238_82%_60%)]/6 p-3 text-[11px] leading-relaxed text-muted-foreground">
          {tr("逾期未還將依租借規則計算；歸還時按下「歸還行動電源」，機器人會前往收取。")}
        </div>
        <button
          onClick={() => setStep("plan")}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(238_82%_60%)] py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30"
        >
          {tr("選擇租借方案")} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (step === "plan") {
    return (
      <div key="plan" className="fc-flow-step">
        <StepHead title="選擇租借方案" sub="依需求選擇最划算的時段" />
        <div className="mt-3 space-y-2">
          {PLANS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPlan(p);
                setStep("pick");
              }}
              className="flex w-full items-center gap-3 rounded-2xl border-2 border-border p-4 text-left transition hover:border-[hsl(238_82%_60%)] hover:bg-[hsl(238_82%_60%)]/5"
            >
              <Clock className="h-8 w-8 text-[hsl(238_82%_60%)]" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="text-sm font-bold">{tr(p.label)}</div>
                  {p.tag && (
                    <span className="rounded-full bg-[hsl(30_95%_55%)] px-2 py-0.5 text-[10px] font-bold text-white">
                      {tr(p.tag)}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-muted-foreground">{tr(p.hint)}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-[hsl(238_82%_60%)]">NT$ {p.price}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (step === "pick") {
    return (
      <div key="pick" className="fc-flow-step">
        <StepHead
          title="選擇行動電源"
          sub={`${tr("租借方案")}：${tr(plan?.label ?? "")} · NT$ ${plan?.price}`}
        />
        <div className="mt-3 space-y-2">
          {banks.length === 0 ? (
            <div className="rounded-xl bg-amber-50 p-4 text-center text-xs text-amber-800">
              {tr("目前沒有可租借的行動電源，請稍後再試。")}
            </div>
          ) : (
            banks.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  setPb(b);
                  setStep("pay");
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left hover:border-primary"
              >
                {b.chargeLabel !== undefined ? (
                  <BatteryCharging className="h-5 w-5 text-success" />
                ) : (
                  <BatteryIcon pct={b.battery} />
                )}
                <div className="flex-1">
                  <div className="text-sm font-semibold">
                    {b.slot ? `${tr("槽位")} ${b.slot} · ` : ""}
                    {b.id}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {b.chargeLabel !== undefined
                      ? tr(b.chargeLabel)
                      : tr("電量 {{battery}}%", { battery: b.battery })}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // pay
  return (
    <div key="pay" className="fc-flow-step">
      <PaymentSheet
        summary={[
          { k: "租借方案", v: tr(plan!.label) },
          {
            k: "行動電源",
            v: `${pb!.slot ? `${tr("槽位")} ${pb!.slot} · ` : ""}${pb!.id}（${pb!.chargeLabel !== undefined ? tr(pb!.chargeLabel) : `${pb!.battery}%`}）`,
          },
          { k: "租借費用", v: `NT$ ${plan!.price}` },
          { k: "押金（歸還退還）", v: `NT$ ${DEPOSIT}` },
        ]}
        total={plan!.price + DEPOSIT}
        cta={tr("確認付款並租借")}
        busy={busy}
        onPay={() => onRent(pb!, plan!)}
      />
    </div>
  );
}

function SpecCell({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg border border-border p-2.5">
      <dt className="text-[10px] text-muted-foreground">{tr(k)}</dt>
      <dd className="mt-0.5 text-xs font-semibold">{tr(v)}</dd>
    </div>
  );
}
function StepHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      <h2 className="text-lg font-bold">{tr(title)}</h2>
      {sub && <p className="text-[11px] text-muted-foreground">{tr(sub)}</p>}
    </div>
  );
}
function BatteryIcon({ pct }: { pct: number }) {
  if (pct >= 70) return <BatteryFull className="h-5 w-5 text-success" />;
  if (pct >= 35) return <BatteryMedium className="h-5 w-5 text-warning" />;
  return <BatteryLow className="h-5 w-5 text-destructive" />;
}

/* ============= Payment sheet ============= */
function PaymentSheet({
  summary,
  total,
  cta,
  busy,
  onPay,
}: {
  summary: { k: string; v: string }[];
  total: number;
  cta: string;
  busy: boolean;
  onPay: () => void;
}) {
  const [method, setMethod] = useState(PAYMENTS[0].id);
  const [processing, setProcessing] = useState(false);
  function pay() {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      onPay();
    }, 900); // simulate
  }
  return (
    <div className="fc-payment-sheet">
      <StepHead title="訂單摘要" />
      <div className="fc-payment-summary mt-3 space-y-1.5 rounded-xl bg-secondary p-3 text-sm">
        {summary.map((r) => (
          <div key={r.k} className="flex justify-between">
            <span className="text-muted-foreground">{tr(r.k)}</span>
            <span className="font-medium">{tr(r.v)}</span>
          </div>
        ))}
        <div className="my-1 border-t border-border" />
        <div className="flex justify-between text-base font-bold">
          <span>{tr("總金額")}</span>
          <span>NT$ {total}</span>
        </div>
      </div>
      <div className="fc-payment-label mt-4 text-xs font-semibold text-muted-foreground">
        {tr("付款方式")}
      </div>
      <div className="fc-payment-methods mt-2 grid grid-cols-3 gap-2">
        {PAYMENTS.map((p) => {
          const I = p.icon;
          const active = method === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setMethod(p.id)}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2.5 text-[11px] font-medium transition ${
                active ? "border-primary bg-primary/5" : "border-border"
              }`}
            >
              <I className="h-5 w-5" style={{ color: p.color }} />
              {tr(p.label)}
            </button>
          );
        })}
      </div>
      <button
        disabled={busy || processing}
        onClick={pay}
        className="fc-payment-submit mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-blue-500/30 disabled:opacity-60"
      >
        {processing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> {tr("付款處理中...")}
          </>
        ) : (
          cta
        )}
      </button>
      <p className="fc-payment-note mt-2 text-center text-[10px] text-muted-foreground">
        {tr("此為示範環境，未實際扣款")}
      </p>
    </div>
  );
}

/* ============= Return ============= */
function ReturnPanel({
  emptySlots,
  busy,
  onReturn,
}: {
  emptySlots: number;
  busy: boolean;
  onReturn: () => void;
}) {
  return (
    <div className="fc-flow-step text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[hsl(238_82%_60%)]/10 text-[hsl(238_82%_60%)]">
        <PackageOpen className="h-8 w-8" />
      </div>
      <h2 className="mt-3 text-xl font-bold">{tr("歸還行動電源")}</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {tr("抵達後，請依畫面指定槽位放回行動電源。")}
      </p>
      <div
        className={`mt-3 rounded-xl px-3 py-2 text-xs ${emptySlots > 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
      >
        {emptySlots > 0
          ? tr("目前有 {{count}} 個空槽可歸還", { count: emptySlots })
          : tr("目前沒有空槽，暫停歸還")}
      </div>
      <div className="fc-return-visual mt-5 flex h-28 items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/30 text-xs text-muted-foreground">
        <div className="text-center">
          <div className="fc-return-bank" aria-hidden="true">
            <BatteryCharging className="mx-auto h-9 w-9" />
            <i />
          </div>
          <div className="mt-2">{tr("機器人將前往您的服務點")}</div>
        </div>
      </div>
      <button
        disabled={busy || emptySlots === 0}
        onClick={onReturn}
        className="mt-4 w-full rounded-xl bg-[hsl(238_82%_60%)] py-3 text-sm font-semibold text-white disabled:opacity-60"
      >
        {busy ? tr("呼叫中...") : emptySlots === 0 ? tr("暫無可用空槽") : tr("呼叫機器人前來收回")}
      </button>
    </div>
  );
}

/* ============= Shop ============= */
function ShopPanel({
  cart,
  setCart,
}: {
  cart: Record<string, number>;
  setCart: (c: Record<string, number>) => void;
}) {
  const [tab, setTab] = useState<"drink" | "snack">("drink");
  const [detail, setDetail] = useState<ShopItem | null>(null);
  function change(id: string, delta: number) {
    setCart({ ...cart, [id]: Math.max(0, (cart[id] ?? 0) + delta) });
  }
  const items = SHOP.filter((x) => x.category === tab);
  return (
    <div>
      <div className="flex gap-1 rounded-xl bg-secondary p-1">
        <TabBtn
          active={tab === "drink"}
          onClick={() => setTab("drink")}
          icon={Coffee}
          label="飲料"
        />
        <TabBtn
          active={tab === "snack"}
          onClick={() => setTab("snack")}
          icon={Cookie}
          label="零食"
        />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {items.map((it) => {
          const qty = cart[it.id] ?? 0;
          const out = it.stock === 0;
          return (
            <div
              key={it.id}
              className={`rounded-xl border border-border bg-white p-3 ${out ? "opacity-50" : ""}`}
            >
              <button onClick={() => setDetail(it)} className="block w-full text-left">
                <div className="text-3xl">{it.emoji}</div>
                <div className="mt-1 text-sm font-semibold">{tr(it.name)}</div>
                <div className="flex items-center gap-1 text-xs">
                  <span className="font-bold text-[hsl(30_95%_45%)]">NT$ {it.price}</span>
                  {it.temp === "cold" && (
                    <span className="rounded-full bg-blue-100 px-1.5 text-[9px] text-blue-700">
                      {tr("冷")}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {out ? tr("已售完") : tr("庫存 {{count}}", { count: it.stock })}
                </div>
              </button>
              {out ? (
                <button
                  disabled
                  className="mt-2 w-full rounded-lg bg-muted py-1.5 text-xs font-semibold text-muted-foreground"
                >
                  {tr("已售完")}
                </button>
              ) : qty === 0 ? (
                <button
                  onClick={() => change(it.id, 1)}
                  className="mt-2 w-full rounded-lg bg-[hsl(30_95%_55%)] py-1.5 text-xs font-semibold text-white"
                >
                  {tr("加入購物車")}
                </button>
              ) : (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-secondary p-1">
                  <button
                    onClick={() => change(it.id, -1)}
                    className="rounded-md bg-background p-1"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-sm font-semibold">{qty}</span>
                  <button onClick={() => change(it.id, 1)} className="rounded-md bg-background p-1">
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {detail && (
        <ProductDetailModal
          item={detail}
          qty={cart[detail.id] ?? 0}
          onChange={(d) => change(detail.id, d)}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
function TabBtn({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Coffee;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
        active ? "bg-white text-foreground shadow" : "text-muted-foreground"
      }`}
    >
      <Icon className="h-3.5 w-3.5" /> {tr(label)}
    </button>
  );
}
function ProductDetailModal({
  item,
  qty,
  onChange,
  onClose,
}: {
  item: ShopItem;
  qty: number;
  onChange: (d: number) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-card p-5 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button onClick={onClose} className="rounded-full p-1 hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="text-center">
          <div className="text-7xl">{item.emoji}</div>
          <div className="mt-2 text-lg font-bold">{tr(item.name)}</div>
          <div className="text-2xl font-black text-[hsl(30_95%_45%)]">NT$ {item.price}</div>
        </div>
        <dl className="mt-4 space-y-1.5 rounded-xl bg-secondary p-3 text-xs">
          <Row k="容量/重量" v={item.desc} />
          <Row k="庫存" v={item.stock > 0 ? tr("{{count}} 件", { count: item.stock }) : "已售完"} />
          <Row k="保存方式" v={item.temp === "cold" ? "冷藏保存" : "常溫保存"} />
          <Row k="過敏原" v="請詳閱包裝標示" />
        </dl>
        {item.stock > 0 &&
          (qty === 0 ? (
            <button
              onClick={() => onChange(1)}
              className="mt-4 w-full rounded-xl bg-[hsl(30_95%_55%)] py-3 text-sm font-bold text-white"
            >
              {tr("加入購物車")}
            </button>
          ) : (
            <div className="mt-4 flex items-center justify-between rounded-xl bg-secondary p-2">
              <button onClick={() => onChange(-1)} className="rounded-lg bg-background p-2">
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-base font-bold">{qty}</span>
              <button onClick={() => onChange(1)} className="rounded-lg bg-background p-2">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{tr(k)}</span>
      <span className="font-medium">{tr(v)}</span>
    </div>
  );
}

/* ============= Cart Bar with drawer ============= */
function CartBar({
  count,
  total,
  items,
  onSetCart,
  busy,
  onCheckout,
}: {
  count: number;
  total: number;
  items: { item: ShopItem; qty: number }[];
  onSetCart: (c: Record<string, number>) => void;
  busy: boolean;
  onCheckout: (total: number) => void;
}) {
  const [open, setOpen] = useState(false);
  function set(id: string, qty: number) {
    const next: Record<string, number> = {};
    items.forEach(({ item, qty: q }) => {
      next[item.id] = q;
    });
    next[id] = Math.max(0, qty);
    onSetCart(next);
  }
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <button onClick={() => setOpen(true)} className="flex-1 text-left">
            <div className="text-xs text-muted-foreground">
              {tr("{{count}} 件商品 · 點擊查看", { count })}
            </div>
            <div className="text-lg font-bold">NT$ {total}</div>
          </button>
          <button
            disabled={busy}
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-[hsl(30_95%_55%)] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/30 disabled:opacity-60"
          >
            <ShoppingCart className="h-4 w-4" /> {tr("前往結帳")}
          </button>
        </div>
      </div>
      {open && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-card p-5 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-lg font-bold">{tr("購物車")}</div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-1 hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {items.map(({ item, qty }) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-border p-3"
                >
                  <div className="text-2xl">{item.emoji}</div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{tr(item.name)}</div>
                    <div className="text-xs text-muted-foreground">
                      NT$ {item.price} × {qty}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-secondary p-1">
                    <button
                      onClick={() => set(item.id, qty - 1)}
                      className="rounded-md bg-background p-1"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                    <button
                      onClick={() => set(item.id, qty + 1)}
                      className="rounded-md bg-background p-1"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => set(item.id, 0)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <PaymentSheet
                summary={items.map(({ item, qty }) => ({
                  k: `${tr(item.name)} × ${qty}`,
                  v: `NT$ ${item.price * qty}`,
                }))}
                total={total}
                cta={tr("確認付款並下單")}
                busy={busy}
                onPay={() => {
                  setOpen(false);
                  onCheckout(total);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ============= Nav ============= */
function NavPanel({
  locations,
  currentCode,
  busy,
  onGo,
}: {
  locations: Location[];
  currentCode: string;
  busy: boolean;
  onGo: (l: Location) => void;
}) {
  const [q, setQ] = useState("");
  const dests = locations.filter((l) => l.code !== currentCode);
  const filtered = q
    ? dests.filter(
        (l) =>
          l.name.toLowerCase().includes(q.toLowerCase()) ||
          tr(l.name).toLowerCase().includes(q.toLowerCase()) ||
          l.code.toLowerCase().includes(q.toLowerCase()),
      )
    : dests;
  return (
    <div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-white px-3 py-2.5">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tr("搜尋店家、餐廳、洗手間或設施")}
          className="flex-1 bg-transparent text-sm outline-none"
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {NAV_TAGS.map((t) => (
          <button
            key={t}
            onClick={() => setQ(tr(t))}
            className="rounded-full border border-border bg-white px-3 py-1 text-[11px] hover:border-[hsl(150_70%_42%)] hover:text-[hsl(150_70%_35%)]"
          >
            {tr(t)}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            {tr("找不到符合結果")}
          </div>
        )}
        {filtered.map((l) => (
          <div
            key={l.code}
            className="flex items-center gap-3 rounded-xl border border-border bg-white p-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[hsl(150_70%_42%)]/10 text-[hsl(150_70%_35%)]">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{tr(l.name)}</div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="font-mono uppercase">{l.code}</span>
                <span>{tr("· 營業中")}</span>
              </div>
            </div>
            <button
              disabled={busy}
              onClick={() => onGo(l)}
              className="flex items-center gap-1 rounded-lg bg-[hsl(150_70%_42%)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              <Navigation className="h-3 w-3" /> {tr("帶路")}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============= CallBot ============= */
function CallBotPanel({
  busy,
  onCall,
}: {
  busy: boolean;
  onCall: (purpose: string, note: string) => void;
}) {
  const purposes = ["租借行動電源", "購買飲料或零食", "場域帶路", "AI 客服無法解決", "其他服務"];
  const [purpose, setPurpose] = useState(purposes[0]);
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  return (
    <div>
      <div className="flex items-center gap-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(190_85%_50%)]/15 text-[hsl(190_85%_38%)]">
          <PhoneCall className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold">{tr("呼叫 FlowCharge")}</h2>
          <p className="text-[11px] text-muted-foreground">{tr("預估到達時間 1~3 分鐘")}</p>
        </div>
      </div>
      <div className="mt-4 text-xs font-semibold text-muted-foreground">{tr("呼叫用途")}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {purposes.map((p) => (
          <button
            key={p}
            onClick={() => setPurpose(p)}
            className={`rounded-xl border p-2.5 text-xs font-medium transition ${
              purpose === p
                ? "border-[hsl(190_85%_45%)] bg-[hsl(190_85%_50%)]/10 text-[hsl(190_85%_35%)]"
                : "border-border"
            }`}
          >
            {tr(p)}
          </button>
        ))}
      </div>
      <div className="mt-4 text-xs font-semibold text-muted-foreground">{tr("備註（選填）")}</div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder={tr("例如：我在服務台旁的座位")}
        className="mt-1.5 w-full rounded-xl border border-input bg-background p-3 text-sm outline-none focus:border-ring"
      />
      <button
        disabled={busy}
        onClick={() => setConfirm(true)}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(190_85%_45%)] py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/30 disabled:opacity-60"
      >
        <Bot className="h-4 w-4" /> {tr("呼叫 FlowCharge")}
      </button>
      {confirm && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirm(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-card p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-base font-bold">{tr("確認呼叫？")}</div>
            <div className="mt-2 rounded-xl bg-secondary p-3 text-sm">
              <Row k="用途" v={purpose} />
              {note && <Row k="備註" v={note} />}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setConfirm(false)}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium"
              >
                {tr("取消")}
              </button>
              <button
                onClick={() => {
                  setConfirm(false);
                  onCall(purpose, note);
                }}
                className="flex-1 rounded-xl bg-[hsl(190_85%_45%)] py-2.5 text-sm font-bold text-white"
              >
                {tr("確認呼叫")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============= AI Chat ============= */
type ChatMsg = { role: "user" | "bot"; text: string; suggestStaff?: boolean };
function AIChatModal({
  availableCount,
  onClose,
  onCallService,
}: {
  availableCount: number;
  onClose: () => void;
  onCallService: () => void;
}) {
  const [msgs, setMsgs] = useState<ChatMsg[]>([
    {
      role: "bot",
      text: "您好！我是 FlowCharge AI 客服，可以協助您了解行動電源租借、商品購買、賣場位置等問題，請問有什麼可以幫您？",
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 9e9, behavior: "smooth" });
  }, [msgs]);

  function ask(q: string) {
    q = q.trim();
    if (!q) return;
    const { text, suggestStaff } = fakeReply(q, availableCount);
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "bot", text, suggestStaff }]);
    setInput("");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
      <div className="flex h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-card sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[hsl(275_85%_60%)]/15 text-[hsl(275_85%_60%)]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold">{tr("FlowCharge AI 客服")}</div>
              <div className="text-[11px] text-success">{tr("● 線上")}</div>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
          {msgs.map((m, i) => (
            <div key={i}>
              <div className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                    m.role === "user" ? "bg-[hsl(275_85%_60%)] text-white" : "bg-secondary"
                  }`}
                >
                  {m.role === "bot" ? tr(m.text) : m.text}
                </div>
              </div>
              {m.suggestStaff && (
                <div className="mt-2 flex flex-col gap-2">
                  <button className="rounded-xl border border-border bg-white py-2 text-xs font-medium">
                    {tr("聯絡真人客服")}
                  </button>
                  <button
                    onClick={onCallService}
                    className="rounded-xl bg-[hsl(190_85%_45%)] py-2 text-xs font-bold text-white"
                  >
                    {tr("呼叫服務機器人")}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-border p-3">
          <div className="mb-2 flex gap-1.5 overflow-x-auto">
            {QUICK_Q.map((q) => (
              <button
                key={q}
                onClick={() => ask(tr(q))}
                className="shrink-0 rounded-full bg-secondary px-3 py-1 text-[11px] hover:bg-secondary/70"
              >
                {tr(q)}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ask(input)}
              placeholder={tr("輸入問題...")}
              className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
            />
            <button
              onClick={() => ask(input)}
              className="rounded-xl bg-[hsl(275_85%_60%)] px-3 text-white"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
function fakeReply(q: string, availableCount: number): { text: string; suggestStaff?: boolean } {
  if (/(電源|充電|power|電池)/i.test(q))
    return {
      text: tr(
        "目前有 {{count}} 顆行動電源可租借，方案從 NT$20/小時到 NT$100/日。請到「租借行動電源」選擇即可。",
        { count: availableCount },
      ),
    };
  if (/(歸還|還|return)/i.test(q))
    return { text: tr("請進入「歸還行動電源」頁面，掃描電源上的 QR Code，或呼叫機器人前來收取。") };
  if (/(飲料|水|咖啡|drink|coffee|water)/i.test(q))
    return { text: tr("我們提供可樂、礦泉水、美式咖啡、檸檬紅茶，售價 NT$20~45。") };
  if (/(零食|洋芋片|巧克力|餅乾|snack|chips|chocolate)/i.test(q))
    return { text: tr("零食有洋芋片、巧克力、夾心餅乾、口香糖，NT$25~40。") };
  if (/(關門|營業|幾點|open|close|hours)/i.test(q))
    return { text: tr("商場營業時間為每日 11:00 – 22:00，週末延長至 22:30。") };
  if (/(廁所|洗手間|toilet)/i.test(q))
    return { text: tr("廁所位於各樓層電梯旁與服務台附近。使用「場域導航」我讓機器人帶您過去。") };
  if (/(停車|parking)/i.test(q))
    return { text: tr("地下 B1~B3 為停車場，前 30 分鐘免費，消費滿 NT$500 可折抵 1 小時。") };
  if (/(活動|優惠|折扣|event|sale|discount)/i.test(q))
    return { text: tr("本週美食街 85 折、指定品牌買一送一，詳情請至服務台。") };
  if (/(餐廳|吃|美食|restaurant|food)/i.test(q))
    return { text: tr("3F 為美食街，1F 有咖啡與輕食，可用「場域導航」查詢。") };
  if (/(hi|hello|你好|哈囉)/i.test(q))
    return { text: tr("您好！請問需要租借行動電源、購買商品，還是需要導航呢？") };
  return {
    text: tr("這個問題需要真人服務人員協助，是否為您聯絡服務台？"),
    suggestStaff: true,
  };
}

/* ============= Task Tracker (local Demo state or live API status) ============= */
export function TaskTracker({
  rich,
  loc,
  onCancel,
  onDone,
  connectionLost,
  progressSynced,
}: {
  rich: RichTask;
  loc: Location | null;
  connectionLost: boolean;
  progressSynced: boolean;
  onCancel: () => void;
  onDone: () => void;
}) {
  const { language } = useLanguage();
  const demo = rich.demo === true;
  const [demoStage, setDemoStage] = useState<SimStage>("pending");
  const [now, setNow] = useState(Date.now);
  const slotTask = rich.kind === "powerbank" || rich.kind === "return";
  const simulateStages = demo && !rich.db.progress_state;
  const action = slotTask && !simulateStages ? powerBankAction(rich.db) : null;
  const secondsRemaining = deadlineSeconds(rich.db.action_deadline, now);
  const canGuide = progressSynced && !connectionLost && secondsRemaining !== 0;
  const changedSlots = rich.db.changed_slots?.length
    ? rich.db.changed_slots
    : rich.db.changed_slot
      ? [rich.db.changed_slot]
      : [];
  const knownWrongSlots = changedSlots
    .filter((slot) => !rich.db.unverified_slots?.includes(slot))
    .join("、");
  const hasUnverifiedSlots = Boolean(rich.db.unverified_slots?.length);
  const showRestoration =
    action === "restore" && canGuide && (!hasUnverifiedSlots || Boolean(knownWrongSlots));
  useEffect(() => {
    if (!demo || !rich.demoTaskId) return;
    const refresh = () => {
      const task = getDemoState().tasks.find((item) => item.id === rich.demoTaskId);
      if (task) setDemoStage(task.stage);
    };
    refresh();
    const unsubscribe = subscribeDemoState(refresh);
    const timer = window.setInterval(() => advanceDemoTask(rich.demoTaskId!), 2200);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [demo, rich.demoTaskId]);

  useEffect(() => {
    if (!rich.db.action_deadline || isTerminal(rich.db.status)) return;
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 1000);
    return () => window.clearInterval(timer);
  }, [rich.db.action_deadline, rich.db.status]);

  const progressStage: Record<string, SimStage> = {
    queued_on_robot: "assigned",
    task_accepted: "assigned",
    precheck: "assigned",
    navigating: "moving",
    arrived: "arrived",
    waiting_action: "serving",
    wrong_slot: "serving",
    verifying_action: "serving",
    result_pending: "serving",
    recovery_required: "serving",
    result_acked: "serving",
  };
  const liveStage: SimStage =
    rich.db.status === "done"
      ? "completed"
      : rich.db.progress_state && progressStage[rich.db.progress_state]
        ? progressStage[rich.db.progress_state]
        : rich.db.status === "in_progress"
          ? "assigned"
          : "pending";
  const activeStage = simulateStages ? demoStage : liveStage;
  const current = STAGES.find((stage) => stage.key === activeStage) ?? STAGES[0];
  const currentStageIndex = Math.max(
    0,
    STAGES.findIndex((stage) => stage.key === activeStage),
  );
  const finished = demo
    ? current.key === "completed" || isTerminal(rich.db.status)
    : isTerminal(rich.db.status);
  const terminalError = rich.db.status === "cancelled" || rich.db.status === "failed";
  const canCancel = demo || rich.db.status === "pending";
  const executing = !demo && rich.db.status === "in_progress";
  const arrived = currentStageIndex >= 3;
  const recoveryRequired = rich.db.progress_state === "recovery_required";
  const syncingResult = ["result_pending", "result_acked"].includes(rich.db.progress_state ?? "");
  const cancelling = !finished && Boolean(rich.db.cancel_requested_at);
  const preparingSlots = action === "preparing" || (demo && slotTask && activeStage === "arrived");
  const canOperate = simulateStages ? activeStage === "serving" : action === "operate" && canGuide;
  const actionRequired =
    !finished &&
    !cancelling &&
    (slotTask ? canOperate : arrived && !syncingResult && !recoveryRequired);
  const waitingWarning =
    actionRequired && (rich.db.warning || (secondsRemaining !== null && secondsRemaining <= 30));
  const restoreMessage = knownWrongSlots
    ? tr("請先將 {{slots}} 號槽恢復原狀，等候機器人確認。", { slots: knownWrongSlots })
    : tr("請將操作錯誤的槽位恢復原狀，等候機器人確認。");

  let heading =
    simulateStages && !terminalError
      ? current.label
      : taskProgressLabel({
          status: rich.db.status,
          progress_state: rich.db.progress_state ?? null,
          cancel_requested_at: rich.db.cancel_requested_at ?? null,
        });
  let detail = simulateStages ? current.hint : rich.db.progress_message || "請等候機器人回報進度。";
  if (terminalError) {
    heading = rich.db.status === "failed" ? "任務執行失敗" : "任務已取消";
    detail = rich.db.result_note || "如仍需要服務，請返回首頁重新建立任務。";
  } else if (finished) {
    detail = "";
  } else if (cancelling) {
    detail = "取消要求已送出，等待機器人安全停止。";
  } else if (syncingResult) {
    detail = "請勿重複操作，正在等待雲端確認結果。";
  } else if (recoveryRequired) {
    detail = rich.db.progress_message || "機器人已停止移動，正在等待系統復原與結果同步。";
  } else if (preparingSlots) {
    heading = "已抵達，準備槽位中，請暫勿取還";
    detail = "";
  } else if (action === "paused") {
    if (rich.db.progress_state !== "verifying_action") heading = "槽位操作暫停";
    detail = rich.db.progress_message || "機器人正在確認槽位或供電狀態，請暫勿取還。";
  } else if (action === "verifying") {
    detail = "請等候機器人確認，暫勿取還。";
  } else if (action === "operate" || action === "restore") {
    detail =
      secondsRemaining === 0
        ? "等待時間已到，正在等待機器人回報結果。"
        : !canGuide || (action === "restore" && !showRestoration)
          ? "請等候機器人確認，暫勿取還。"
          : "";
  }

  const kindLabel = {
    powerbank: "行動電源租借",
    return: "歸還行動電源",
    shop: "商品訂單",
    nav: "場域導航",
    callbot: "呼叫機器人",
  }[rich.kind];

  if (!slotTask && actionRequired) {
    detail =
      rich.kind === "nav"
        ? "跟隨機器人前往目的地"
        : rich.kind === "shop"
          ? "請從機器人商品出口拿取商品"
          : "機器人已到達您的位置";
  }
  const friendlyDetail =
    /[\u3400-\u9fff]/.test(detail) || !detail
      ? detail
      : terminalError
        ? "任務未完成，請返回首頁重新建立需求。"
        : "請依畫面指示等候機器人確認。";
  return (
    <TaskPanel
      kind={rich.kind}
      orderNo={rich.extras?.orderNo ?? "—"}
      heading={heading}
      detail={finished && !terminalError ? "" : showRestoration ? restoreMessage : friendlyDetail}
      stage={currentStageIndex}
      progressState={demo ? activeStage : rich.db.progress_state}
      finished={finished}
      failed={terminalError}
      action={showRestoration ? "restore" : actionRequired && slotTask ? "operate" : null}
      slot={demo && canOperate ? (rich.db.expected_slot ?? 1) : rich.db.expected_slot}
      countdown={secondsRemaining}
      connectionLost={connectionLost}
      warning={waitingWarning}
      unverifiedSlots={rich.db.unverified_slots ?? undefined}
      location={tr(loc?.name ?? rich.db.location_code)}
      destination={rich.extras?.destName ? tr(rich.extras.destName) : undefined}
      total={rich.extras?.total}
      resultNote={rich.db.result_note}
      bankId={rich.extras?.powerBankId}
      plan={rich.extras?.plan?.label}
      canCancel={!finished && canCancel}
      onCancel={onCancel}
      onDone={onDone}
    />
  );
}
