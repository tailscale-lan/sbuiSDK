export type SbuiLocale = "zh-CN" | "ru";

export const DEFAULT_LOCALE: SbuiLocale = "zh-CN";

const zhCN = {
  "dialog.close": "关闭",
  "select.placeholder": "请选择...",
  "datepicker.placeholder": "选择日期和时间...",
  "datepicker.prev_month": "上个月",
  "datepicker.next_month": "下个月",
  "datepicker.time": "时间",
  "datepicker.today": "今天",
  "datepicker.tomorrow": "明天",
  "datepicker.plus_days": "+{n} 天",
  "field.hide": "隐藏",
  "field.show": "显示",
  "field.copy": "复制",
  "field.copied": "已复制",
  "form.empty": "尚未配置表单字段",
  "form.no_input_needed": "下单时无需填写任何信息",
};

export type SbuiMessageKey = keyof typeof zhCN;
export type SbuiMessages = Record<SbuiMessageKey, string>;

const ru: SbuiMessages = {
  "dialog.close": "Закрыть",
  "select.placeholder": "Выберите вариант...",
  "datepicker.placeholder": "Выберите дату и время...",
  "datepicker.prev_month": "Предыдущий месяц",
  "datepicker.next_month": "Следующий месяц",
  "datepicker.time": "Время",
  "datepicker.today": "Сегодня",
  "datepicker.tomorrow": "Завтра",
  "datepicker.plus_days": "+{n} дней",
  "field.hide": "Скрыть",
  "field.show": "Показать",
  "field.copy": "Копировать",
  "field.copied": "Скопировано",
  "form.empty": "Поля формы не настроены",
  "form.no_input_needed": "Скрипт не требует ввода данных от покупателя при оформлении заказа",
};

export const SBUI_MESSAGES: Record<SbuiLocale, SbuiMessages> = {
  "zh-CN": zhCN,
  ru,
};
