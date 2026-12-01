function dateFmt(fmt: string, date: Date): string {
  const o: any = {
    "M+": date.getMonth() + 1,
    "d+": date.getDate(),
    "h+": date.getHours(),
    "m+": date.getMinutes(),
    "s+": date.getSeconds(),
    "q+": Math.floor((date.getMonth() + 3) / 3),
    S: date.getMilliseconds(),
  };
  if (/(y+)/.test(fmt)) {
    fmt = fmt.replace(
      RegExp.$1,
      (date.getFullYear() + "").substr(4 - RegExp.$1.length)
    );
  }
  for (const k in o) {
    if (new RegExp("(" + k + ")").test(fmt)) {
      fmt = fmt.replace(
        RegExp.$1,
        RegExp.$1.length === 1 ? o[k] : ("00" + o[k]).substr(("" + o[k]).length)
      );
    }
  }
  return fmt;
}

function currentlyMonthDays(): Array<string> {
  // 获取当前月份，由此计算本月收支
  const date = new Date();
  const year = date.getFullYear();
  let month: any = date.getMonth() + 1;
  if (month.toString().length === 1) {
    month = "0" + month;
  }
  const d = new Date(year, month, 0);
  return [
    year + "-" + month + "-" + "01 00:00:00",
    year + "-" + month + "-" + d.getDate() + " 23:59:59",
  ];
}

function previousMonthDays(): Array<string> {
  // 获取上月月份，由此计算上月收支
  const date = new Date();
  let year = date.getFullYear();
  let month: any = date.getMonth();
  if (month === 0) {
    year = year - 1;
    month = 12;
  }
  if (month.toString().length === 1) {
    month = "0" + month;
  }
  const d = new Date(year, month, 0);
  return [
    year + "-" + month + "-" + "01 00:00:00",
    year + "-" + month + "-" + d.getDate() + " 23:59:59",
  ];
}

function isValidKey(key: string | number | symbol, object: object): key is keyof typeof object {
  return key in object
}

// 金额/余额统一显示为两位小数，位数不足时补 0。
// null/undefined 视为 0 显示为 0.00；空字符串表示没有值，保持为空；非数字文本原样返回。
function formatMoney(value: any): string {
  if (value === null || value === undefined) {
    return "0.00";
  }
  if (value === "") {
    return "";
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return String(value);
  }
  return num.toFixed(2);
}

export {
  dateFmt,
  currentlyMonthDays,
  previousMonthDays,
  isValidKey,
  formatMoney
};