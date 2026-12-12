export const messages = {
  ru: {
    today: "Сегодня", tomorrow: "Завтра", nextWeek: "+7 дней", nextMonthPreset: "+30 дней",
    previousMonth: "Предыдущий месяц", nextMonth: "Следующий месяц", time: "Время",
    date: "Выберите дату и время...", option: "Выберите вариант...", close: "Закрыть",
    show: "Показать", hide: "Скрыть", copy: "Копировать", copied: "Скопировано",
    language: "Язык интерфейса", empty: "Поля формы не настроены",
    noInput: "Скрипт не требует ввода данных от покупателя при оформлении заказа",
  },
  en: {
    today: "Today", tomorrow: "Tomorrow", nextWeek: "+7 days", nextMonthPreset: "+30 days",
    previousMonth: "Previous month", nextMonth: "Next month", time: "Time",
    date: "Select date and time...", option: "Select an option...", close: "Close",
    show: "Show", hide: "Hide", copy: "Copy", copied: "Copied",
    language: "Interface language", empty: "No form fields configured",
    noInput: "This script requires no input from the customer at checkout",
  },
  "zh-CN": {
    today: "今天", tomorrow: "明天", nextWeek: "+7 天", nextMonthPreset: "+30 天",
    previousMonth: "上个月", nextMonth: "下个月", time: "时间",
    date: "选择日期和时间…", option: "请选择…", close: "关闭",
    show: "显示", hide: "隐藏", copy: "复制", copied: "已复制",
    language: "界面语言", empty: "尚未配置表单字段",
    noInput: "此脚本无需用户在下单时填写信息",
  },
};

export type SbuiMessages = typeof messages.ru;
const displayFields = ["title", "description", "header", "footer", "label", "placeholder", "content", "confirm_text"] as const;
export type NodeTranslations = Partial<Record<typeof displayFields[number], Record<string, string>>>;

// Copy widgets also accept content as the value to copy.
export function isDisplayField(node: object, key: string): boolean {
  if (key === "content") {
    const { type } = node as { type?: string };
    return type === "text" || type === "badge" || type === "alert" || type === "markdown";
  }
  return displayFields.some(field => field === key);
}

// Only presentation fields are eligible. Never localize identifiers, actions or payloads.
export function localizeNode<T extends object>(node: T, locale: string): T {
  const { i18n, ...rest } = node as T & { i18n?: NodeTranslations };
  const { options } = node as { options?: unknown };
  const hasLabels = Array.isArray(options) && options.some(o => o?.i18n);
  if (!i18n && !hasLabels) return node;
  if (hasLabels) {
    Object.assign(rest, { options: options.map(o => o?.i18n ? localizeNode(o, locale) : o) });
  }
  for (const key of displayFields) {
    if (!isDisplayField(node, key)) continue;
    const values = i18n?.[key];
    const text = values?.[locale] ?? values?.[locale.split("-")[0]];
    if (typeof text === "string") Object.assign(rest, { [key]: text });
  }
  return rest as T;
}
