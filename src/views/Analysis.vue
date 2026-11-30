<template>
  <el-row type="flex">
    <div ref="divbookPopover">
      <!-- 使用单向 :visible 绑定，避免 Element Plus 内部的“点击外部关闭”把表格关掉。
           是否关闭完全交给 hidePanel 判断，保证编辑弹窗的遮罩点击只关闭弹窗本身。 -->
      <el-popover placement="bottom-start" trigger="manual" @after-enter="show" @after-leave="hide"
        :visible="popoverVisible" width="900px"
        :popper-style="{ maxWidth: 'calc(100vw - 24px)' }">
        <template #reference><span></span></template>
        <BookTable :category="bookTableCategory" :time="queryDate" :cellStyle="cellStyle"
          @bill-deleted="refreshChart" @bill-updated="refreshChart">
        </BookTable>
      </el-popover>
    </div>
    <el-col>
      <div id="myChart" :style="{ width: '600px', height: '500px' }" ref="pieCharts"></div>
    </el-col>
    <el-col>
      <!-- 日期按钮放在日期显示的上方 -->
      <div class="query-date-row">
        日期<DateTimePicker v-model="queryDate"></DateTimePicker>
      </div>
      <p class="query-date-text">{{ queryDate }}</p>
      <el-select v-model="selectedOption" placeholder="请选择" @change="changeOption">
        <el-option v-for="item in firstLevelOptions" :key="item.id" :label="item.first_level" :value="item.id">
        </el-option>
      </el-select>
    </el-col>
  </el-row>
</template>

<script>
import { getFirstLevel_A, getSpecific_A, getSpecificIdandName_A } from "../tools/dbTools"
import * as echarts from "echarts";
import { currentlyMonthDays } from "../tools/tools";
import DateTimePicker from "../components/DateTimePicker.vue";
import BookTable from "../components/BookTable.vue";

export default {
  name: "book-analysis",
  components: { DateTimePicker, BookTable },
  data() {
    return {
      myChart: {},
      chartOption: {
        xAxis: {
          data: [],
        },
        yAxis: {},
        series: [
          {
            name: "消费",
            type: "bar",
            data: [],
            label: {
              show: true, // 开启显示
              position: "top", // 在上方显示
              distance: 20, // 距离图形元素的距离。当 position 为字符描述值（如 'top'、'insideRight'）时候有效。
              verticalAlign: "middle",
              color: "black",
              fontSize: 12,
            },
          },
        ],
      },
      // X,Y轴数据
      tmp: [],
      // 时间
      queryDate: this.$route.query.date
        ? this.$route.query.date
        : currentlyMonthDays(),
      // 一级分类选项
      firstLevelOptions: [],
      selectedOption: this.$route.query.firstLevel
        ? Number(this.$route.query.firstLevel)
        : 1,
      SpecificIdandName: [],
      bookTableCategory: "",
      popoverVisible: false,
      cellStyle: { padding: 0, background: "#F0FFFF" },
    };
  },
  methods: {
    // 当弹出窗显示完毕后添加监听鼠标点击事件
    show: function () {
      document.addEventListener("click", this.hidePanel, false);
    },
    // 当关闭弹出窗后移除监听鼠标点击事件
    hide: function () {
      document.removeEventListener("click", this.hidePanel, false);
    },
    hidePanel: function (e) {
      const target = e && e.target;
      if (!target || !target.closest) return;

      // 点击在任意浮层内部（表格筛选面板、日期面板、编辑弹窗及其遮罩）时不关闭表格
      if (
        target.closest(".el-popper") ||
        target.closest(".el-overlay") ||
        target.closest(".el-message-box") ||
        target.closest(".el-notification")
      ) {
        return;
      }

      // 点击在触发区域内部时不关闭
      if (this.$refs.divbookPopover && this.$refs.divbookPopover.contains(target)) {
        return;
      }

      // 只有点到真正的外部区域才关闭表格；监听在 @after-leave 中移除
      this.popoverVisible = false;
    },
    // 获取一级分类
    async getFirstLevel() {
      this.firstLevelOptions = await getFirstLevel_A()
    },
    // 获取二级分类数据
    getSpecific() {
      let xAxis = [];
      let yAxis = [];
      getSpecific_A(this.selectedOption, this.queryDate[0], this.queryDate[1]).then(rows => {
        for (let row of rows) {
          xAxis.push(row.specific_category);
          yAxis.push(row.sum.toFixed(2));
        }
      })
      return [xAxis, yAxis];
    },
    getSpecificIdandName: async function () {
      let rows = await getSpecificIdandName_A()
      let tmp = {};
      rows.forEach((row) => {
        tmp[row.specific_category] = row.id;
      });
      return tmp;
    },
    // 数据修改
    changeOption: async function (value) {
      this.selectedOption = value;
      this.tmp = await this.getSpecific();
    },
    // 账单增删改后刷新图表与弹层列表
    refreshChart: async function () {
      this.tmp = await this.getSpecific();
    },
  },
  created: function () {
    this.getSpecificIdandName().then((value) => {
      this.SpecificIdandName = value;
    });
    this.getFirstLevel();
  },
  mounted: function () {
    this.currentMotnthDate = currentlyMonthDays();
    this.myChart = echarts.init(document.getElementById("myChart"));
    let that = this;
    this.myChart.on("click", function (params) {
      that.bookTableCategory = that.SpecificIdandName[params.name];
      that.popoverVisible = true;
    });
    this.tmp = this.getSpecific();
    setTimeout(() => {
      this.myChart.setOption(this.chartOption);
    }, 500);
  },
  beforeUnmount: function () {
    //卸载前移除监听鼠标点击事件
    document.removeEventListener("click", this.hidePanel, false);
  },
  watch: {
    tmp: function (newValue, oldValue) {
      this.chartOption.xAxis.data = newValue[0];
      this.chartOption.series[0].data = newValue[1];
      setTimeout(() => {
        this.myChart.setOption(this.chartOption);
      }, 500);
    },
    queryDate: function (newVlue, oldValue) {
      this.tmp = this.getSpecific();
    },
  },
};
</script>

<style scoped>
/* 日期按钮独立成一行，位于日期文本上方 */
.query-date-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 4px;
}

.query-date-text {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  word-break: break-all;
}
</style>
