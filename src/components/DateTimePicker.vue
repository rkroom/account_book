<template>
  <el-popover ref="dateTimeVisible" @show="selectTime" placement="right" width="450" trigger="click">
    <template #reference>
      <el-button link icon="ArrowDownBold"></el-button>
    </template>
    <el-date-picker
      v-model="queryDateLocal"
      type="datetimerange"
      align="right"
      unlink-panels
      range-separator="至"
      start-placeholder="开始日期"
      end-placeholder="结束日期"
      :shortcuts="pickerOptions"
      :default-time="defaultTime"
      @change="dateTime"
      ref="datePicker"
      value-format="YYYY-MM-DD HH:mm:ss"
      :teleported="false"
    ></el-date-picker>
  </el-popover>
</template>

<script>
import { currentlyMonthDays, previousMonthDays } from "../tools/tools";
const pmd = previousMonthDays();
const cmd = currentlyMonthDays();

// 快捷选项直接返回具体时间，不经过 defaultTime，所以这里自己补齐一天的起止时刻
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 0);
  return d;
}

export default {
  name: "DateTimePicker",
  props: {
    modelValue: {
      type: Array,
      default: function () {
        return [];
      },
    },
    queryDate: {
      type: Array,
      default: function () {
        return [];
      },
    },
  },
  data() {
    // defaultTime 只使用其中的时/分/秒，日期部分会被用户选中的日期覆盖。
    // 传入数组后：开始时间默认 00:00:00，结束时间默认 23:59:59。
    return {
      defaultTime: [
        new Date(2000, 0, 1, 0, 0, 0),
        new Date(2000, 0, 1, 23, 59, 59),
      ],
      queryDateLocal: this.modelValue && this.modelValue.length ? this.modelValue : this.queryDate,
      pickerOptions: [
        {
          text: "最近一周",
          value: () => {
            const end = new Date();
            const start = new Date();
            start.setTime(start.getTime() - 3600 * 1000 * 24 * 7);
            return [startOfDay(start), endOfDay(end)];
          },
        },
        {
          text: "最近30天",
          value: () => {
            const end = new Date();
            const start = new Date();
            start.setTime(start.getTime() - 3600 * 1000 * 24 * 30);
            return [startOfDay(start), endOfDay(end)];
          },
        },
        {
          text: "上一月份",
          value: () => {
            const end = pmd[1];
            const start = pmd[0];
            return [start, end];
          },
        },
        {
          text: "本月",
          value: () => {
            const end = cmd[1];
            const start = cmd[0];
            return [start, end];
          },
        },
      ],
    };
  },
  watch: {
    // 组件通过 v-model 接收时间段，之前只在 data() 里读了一次 queryDate，
    // 父组件更新后不会回显；这里改为跟随 modelValue 同步
    modelValue: {
      handler(val) {
        this.queryDateLocal = val;
      },
      immediate: true,
    },
  },
  methods: {
    selectTime() {
      this.$refs.datePicker.pickerVisible = true;
      this.$refs.datePicker.handleOpen();
    },
    dateTime(value) {
      if (value) {
        this.$emit("update:modelValue", value);
      } else {
        this.$emit("update:modelValue", ["0000-00-00", "now"]);
      }
      //修改值后立即隐藏日期选择器
      this.$refs.dateTimeVisible.hide();
    },
  },
};
</script>