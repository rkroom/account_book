<template>
  <div>
    <el-table :data="tableData" :cell-style="cellStyle">
      <el-table-column prop="date" width="150">
        <template #header>
          日期
          <DateTimePicker v-model="selectedTime"></DateTimePicker>
        </template>
      </el-table-column>

      <el-table-column prop="category">
        <template #header>
          分类
          <el-popover ref="categoryPopover" placement="right" trigger="manual" v-model:visible="categoryVisible">
            <template #reference>
              <el-button link icon="ArrowDownBold" @click="categoryVisible = !categoryVisible"></el-button>
            </template>

            <el-cascader ref="categoriesCascader" :options="categoriesOptions" :props="categoryDefaultParams"
              v-model="categoryId" :show-all-levels="false" :teleported="false"></el-cascader>

            <div class="el-table-filter__bottom">
              <button @click="cleanCategory">清空</button>
              <button @click="handleCategoryChange">确定</button>
            </div>
          </el-popover>
        </template>
      </el-table-column>

      <el-table-column prop="flow">
        <template #header>
          收支
          <el-popover ref="flowPopover" placement="right" trigger="manual" v-model:visible="flowVisible">
            <template #reference>
              <el-button link icon="ArrowDownBold" @click="flowVisible = !flowVisible"></el-button>
            </template>

            <el-cascader ref="flowCascader" :options="flowOptions" :props="defaultParams" v-model="selectFlow"
              :show-all-levels="false" :teleported="false"></el-cascader>

            <div class="el-table-filter__bottom">
              <button @click="cleanFlow">清空</button>
              <button @click="handleFlowChange">确定</button>
            </div>
          </el-popover>
        </template>
      </el-table-column>

      <el-table-column label="金额" align="right" class-name="money-cell">
        <template #default="scope">{{ formatMoney(scope.row.detailed) }}</template>
      </el-table-column>

      <el-table-column prop="account" width="120">
        <template #header>
          账户
          <el-popover ref="accountPopover" placement="right" trigger="manual" v-model:visible="accountVisible">
            <template #reference>
              <el-button link icon="ArrowDownBold" @click="accountVisible = !accountVisible"></el-button>
            </template>

            <el-cascader ref="accountCascader" :options="accountOptions" :props="defaultParams" v-model="selectAccount"
              :show-all-levels="false" :teleported="false"></el-cascader>

            <div class="el-table-filter__bottom">
              <button @click="cleanAccount">清空</button>
              <button @click="handleAccountChange">确定</button>
            </div>
          </el-popover>
        </template>
      </el-table-column>

      <el-table-column v-if="showBalance" label="余额" width="120" align="right" class-name="money-cell">
        <template #default="scope">{{ formatMoney(scope.row.balance) }}</template>
      </el-table-column>

      <el-table-column prop="aim_account" width="120" label="目标账户"></el-table-column>

      <el-table-column prop="comment" label="备注" :show-overflow-tooltip="true" width="100"></el-table-column>

      <el-table-column label="操作" width="130">
        <template #default="scope">
          <!-- 阻止冒泡，避免点击按钮时触发外层表格的展开/收起 -->
          <div class="row-actions" @click.stop>
            <el-button v-if="editable" link @click.stop="handleEdit(scope.$index, scope.row)">
              编辑
            </el-button>
            <el-button link @click.stop="handleDelete(scope.$index, scope.row)">
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <EditBill v-model="editVisible" :bill-id="editBillId" @updated="handleBillUpdated" />

    <div class="table-footer">
      <el-pagination background layout="prev, pager, next" :total="totalPage" :page-size="pageSize"
        :current-page="currentPage" @current-change="handlePage" />

      <!-- 与表格最后一列（「操作」，宽 130px）同宽并居中，让导出按钮落在该列正下方 -->
      <div class="footer-action-column">
        <el-button icon="Download" :loading="exporting" @click="handleExport">
          导出
        </el-button>
      </div>
    </div>
  </div>
</template>

<script>
import DateTimePicker from "./DateTimePicker.vue";
import EditBill from "./EditBill.vue";
import ExcelJS from "exceljs";
import {
  getAccountNames,
  deleteBill,
  gettotalpages,
  gettabledata_s,
  gettabledataForExport,
  gettabledataWithBalance,
  getAccountType_s,
  getCategoryName_s,
  getAccountIDName,
  getSelect_s,
} from "../tools/dbTools";
import { createCategoryCascaderProps } from "../tools/cascader";
import { dateFmt, formatMoney } from "../tools/tools";

// 导出时尽量让金额以数字形式写入，便于在 Excel 中计算
function toNumberOrRaw(value) {
  if (value === null || value === undefined || value === "") {
    return value;
  }
  const num = Number(value);
  return Number.isNaN(num) ? value : num;
}

export default {
  name: "BookTable",
  components: { DateTimePicker, EditBill },
  emits: ["bill-deleted", "bill-updated"],

  props: {
    account: {
      type: [String, Number],
      default: "%",
    },
    cellStyle: {
      type: Object,
      default: () => ({}),
    },
    time: {
      type: Array,
      default: () => ["0000-00-00", "now"],
    },
    category: {
      type: [String, Number],
      default: "%",
    },
    flow: {
      type: String,
      default: "%",
    },
    showBalance: {
      type: Boolean,
      default: false,
    },
    editable: {
      type: Boolean,
      default: true,
    },
  },

  data() {
    return {
      categoryDefaultParams: createCategoryCascaderProps(),
      defaultParams: {
        expandTrigger: "hover",
        label: "name",
        value: "id",
      },

      tableData: [],
      totalPage: 0,
      currentPage: 1,
      pageSize: 13,

      accountName: {},
      accountType: {},
      categoryName: {},

      selectedTime: this.time,

      categoriesOptions: [],
      categoryId: this.category === "%" ? [] : [this.category],
      categoryParam: this.category === "%" ? "%" : [this.category],

      flowOptions: [
        { id: "income", name: "收入" },
        { id: "consume", name: "支出" },
        { id: "transfer", name: "转账" },
      ],
      selectFlow: this.flow === "%" ? [] : [this.flow],
      flowParam: this.flow === "%" ? "%" : [this.flow],

      accountOptions: [],
      selectAccount: this.account === "%" ? [] : [this.account],
      accountParam: this.account,

      categoryVisible: false,
      flowVisible: false,
      accountVisible: false,

      appendTableHandler: null,

      editVisible: false,
      editBillId: null,

      exporting: false,
    };
  },

  methods: {
    // 金额统一显示两位小数（位数不足补 0），用于表格列渲染
    formatMoney,

    getFilterValues() {
      return {
        accountValue: this.accountParam,
        categoryValue:
          this.categoryParam === "%"
            ? "%"
            : this.categoryParam[this.categoryParam.length - 1],
        flowValue: this.flowParam === "%" ? "%" : this.flowParam[0],
        startTime: this.selectedTime[0],
        endTime: this.selectedTime[1],
      };
    },

    async fetchTotal() {
      const { accountValue, categoryValue, flowValue, startTime, endTime } =
        this.getFilterValues();

      const r = await gettotalpages(
        accountValue,
        categoryValue,
        startTime,
        endTime,
        flowValue
      );

      this.totalPage = r ? r.count : 0;
    },

    async fetchTableData(page = this.currentPage) {
      const { accountValue, categoryValue, flowValue, startTime, endTime } =
        this.getFilterValues();

      const offset = (page - 1) * this.pageSize;
      this.currentPage = page;

      if (this.showBalance) {
        this.tableData = await gettabledataWithBalance(
          accountValue,
          categoryValue,
          startTime,
          endTime,
          flowValue,
          this.pageSize,
          offset
        );
      } else {
        this.tableData = await gettabledata_s(
          accountValue,
          categoryValue,
          startTime,
          endTime,
          flowValue,
          this.pageSize,
          offset
        );
      }
    },

    async refreshCurrentPage() {
      await this.fetchTotal();

      const maxPage = Math.max(1, Math.ceil(this.totalPage / this.pageSize));
      if (this.currentPage > maxPage) {
        this.currentPage = maxPage;
      }

      await this.fetchTableData(this.currentPage);
    },

    async reloadFirstPage() {
      this.currentPage = 1;
      await this.fetchTotal();
      await this.fetchTableData(1);
    },

    syncAccountFromProp() {
      this.accountParam = this.account;
      this.selectAccount = this.account === "%" ? [] : [this.account];
    },

    syncCategoryFromProp() {
      if (this.category === "%") {
        this.categoryParam = "%";
        this.categoryId = [];
      } else {
        this.categoryParam = [this.category];
        this.categoryId = [this.category];
      }
    },

    syncFlowFromProp() {
      if (this.flow === "%") {
        this.flowParam = "%";
        this.selectFlow = [];
      } else {
        this.flowParam = [this.flow];
        this.selectFlow = [this.flow];
      }
    },

    getAccountName() {
      return getAccountNames();
    },

    getAccountType() {
      this.accountType = getAccountType_s();
    },

    getCategoryName() {
      this.categoryName = getCategoryName_s();
    },

    async getAccountOptions() {
      return await getAccountIDName();
    },

    async getSelect() {
      return await getSelect_s();
    },

    async getdata() {
      this.accountOptions = await this.getAccountOptions();
      this.categoriesOptions = await this.getSelect();
      this.accountName = await this.getAccountName();
      await this.getCategoryName();
      await this.getAccountType();
      await this.reloadFirstPage();
    },

    receive() {
      const flowlist = {
        consume: "支出",
        income: "收入",
        transfer: "转账",
      };

      this.appendTableHandler = async (row) => {
        if (this.showBalance) {
          await this.refreshCurrentPage();
          return;
        }

        this.tableData.unshift({
          id: row.id,
          date: row.when_time.substring(0, 16),
          category: this.categoryName[row.types_id],
          flow: flowlist[row.flow],
          detailed: row.detailed,
          account: this.accountName[row.account_info_id],
          aim_account: this.accountName[row.aim_account_id],
          comment: row.comment,
          flowSign: row.flow,
          account_id: row.account_info_id,
          aim_account_id: row.aim_account_id,
        });

        if (this.tableData.length > this.pageSize) {
          this.tableData.pop();
        }

        await this.fetchTotal();
      };

      this.$bus.on("appendTable", this.appendTableHandler);
    },

    handleEdit(index, row) {
      this.editBillId = row.id;
      this.editVisible = true;
    },

    async handleBillUpdated() {
      await this.refreshCurrentPage();
      this.$emit("bill-updated");
    },

    async handleDelete(index, row) {
      try {
        await this.$confirm(
          "此操作将删除金额为 " + formatMoney(row.detailed) + " 的记录, 是否继续?",
          "提示",
          {
            confirmButtonText: "确定",
            cancelButtonText: "取消",
            type: "warning",
          }
        );

        await deleteBill(row.id);
        await this.refreshCurrentPage();
        this.$emit("bill-deleted");

        this.$notify({
          type: "success",
          message: "删除成功!",
        });
      } catch (error) {
        if (error === "cancel" || error === "close") {
          this.$notify({
            type: "info",
            message: "已取消删除",
          });
        } else {
          this.$notify({
            type: "error",
            message: "删除失败，请稍后重试",
          });
          console.error(error);
        }
      }
    },

    handlePage(value) {
      this.fetchTableData(value);
    },

    async handleExport() {
      if (this.exporting) {
        return;
      }

      const { accountValue, categoryValue, flowValue, startTime, endTime } =
        this.getFilterValues();

      this.exporting = true;
      try {
        const withBalance = this.showBalance && accountValue !== "%";
        // 余额是「单个账户在某时点的余额」，多账户视图下语义不成立，这里不导出并明确告知
        if (this.showBalance && !withBalance) {
          this.$notify({
            type: "info",
            message: "多账户视图下不导出余额列",
          });
        }

        const rows = await gettabledataForExport(
          accountValue,
          categoryValue,
          startTime,
          endTime,
          flowValue,
          withBalance
        );

        if (!rows || !rows.length) {
          this.$notify({
            type: "warning",
            message: "当前筛选条件下没有可导出的数据",
          });
          return;
        }

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("账单");

        const columns = [
          { header: "日期", key: "date", width: 18 },
          { header: "分类", key: "category", width: 16 },
          { header: "收支", key: "flow", width: 10 },
          { header: "金额", key: "detailed", width: 12 },
          { header: "账户", key: "account", width: 16 },
        ];
        if (withBalance) {
          columns.push({ header: "余额", key: "balance", width: 12 });
        }
        columns.push(
          { header: "目标账户", key: "aim_account", width: 16 },
          { header: "备注", key: "comment", width: 24 }
        );

        worksheet.columns = columns;
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).alignment = { vertical: "middle" };

        rows.forEach((row) => {
          worksheet.addRow({
            date: row.date,
            category: row.category,
            flow: row.flow,
            detailed: toNumberOrRaw(row.detailed),
            account: row.account,
            balance: withBalance ? toNumberOrRaw(row.balance) : undefined,
            aim_account: row.aim_account,
            comment: row.comment,
          });
        });

        // 金额 / 余额保留两位小数
        ["detailed", "balance"].forEach((key) => {
          const col = columns.findIndex((item) => item.key === key) + 1;
          if (col > 0) {
            worksheet.getColumn(col).numFmt = "0.00";
          }
        });

        worksheet.views = [{ state: "frozen", ySplit: 1 }];

        const buffer = await workbook.xlsx.writeBuffer();
        const nodeBuffer = Buffer.from(buffer);

        const filenameParts = ["账单"];
        if (accountValue !== "%" && this.accountName[accountValue]) {
          filenameParts.push(this.accountName[accountValue]);
        }
        if (startTime && endTime) {
          filenameParts.push(
            `${String(startTime).slice(0, 10)}_${String(endTime).slice(0, 10)}`
          );
        }
        filenameParts.push(dateFmt("yyyy-MM-dd", new Date()));

        // 去掉 Windows 文件名中的非法字符
        const filename = filenameParts
          .join("_")
          .replace(/[\\/:*?"<>|]/g, "-");

        await window.electronAPI.saveFile(nodeBuffer, `${filename}.xlsx`);

        this.$notify({
          type: "success",
          message: `导出成功，共 ${rows.length} 条记录`,
        });
      } catch (error) {
        const message =
          error && error.message ? String(error.message) : String(error || "");
        // 用户在保存对话框中取消，不提示错误
        if (
          message.includes("用户取消保存") ||
          message === "cancel" ||
          message === "close"
        ) {
          return;
        }
        console.error(error);
        this.$notify({
          type: "error",
          message: "导出失败，请稍后重试",
        });
      } finally {
        this.exporting = false;
      }
    },

    async handleCategoryChange() {
      this.categoryParam =
        this.categoryId && this.categoryId.length ? this.categoryId : "%";
      this.categoryVisible = false;
      await this.reloadFirstPage();
    },

    cleanCategory() {
      this.categoryId = [];
      this.handleCategoryChange();
    },

    async handleFlowChange() {
      this.flowParam =
        this.selectFlow && this.selectFlow.length ? this.selectFlow : "%";
      this.flowVisible = false;
      await this.reloadFirstPage();
    },

    cleanFlow() {
      this.selectFlow = [];
      this.handleFlowChange();
    },

    async handleAccountChange() {
      this.accountParam =
        this.selectAccount && this.selectAccount.length
          ? this.selectAccount[0]
          : "%";
      this.accountVisible = false;
      await this.reloadFirstPage();
    },

    cleanAccount() {
      this.selectAccount = [];
      this.handleAccountChange();
    },
  },

  created() {
    this.getdata();
  },

  mounted() {
    this.receive();
  },

  beforeUnmount() {
    if (this.appendTableHandler && this.$bus.off) {
      this.$bus.off("appendTable", this.appendTableHandler);
    }
  },

  watch: {
    async account() {
      this.syncAccountFromProp();
      await this.reloadFirstPage();
    },

    async selectedTime() {
      await this.reloadFirstPage();
    },

    async time() {
      this.selectedTime = this.time;
      await this.reloadFirstPage();
    },

    async category() {
      this.syncCategoryFromProp();
      await this.reloadFirstPage();
    },

    async flow() {
      this.syncFlowFromProp();
      await this.reloadFirstPage();
    },
  },
};

</script>

<style scoped>
.table-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}

/* 与表格最后一列「操作」保持一致，按钮贴该列左边缘 */
.footer-action-column {
  width: 118px;
  flex: none;
  display: flex;
  justify-content: flex-start;
}

.footer-action-column .el-button {
  margin: 0;
}

/* 金额/余额单元格：等宽数字，保证小数点在小数部分严格对齐 */
:deep(.money-cell) {
  font-variant-numeric: tabular-nums;
}

.row-actions {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 4px;
}

.row-actions :deep(.el-button) {
  padding: 0;
  margin-left: 0;
  white-space: nowrap;
}
</style>