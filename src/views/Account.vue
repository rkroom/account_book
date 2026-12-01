<template>
  <div>
    <el-table :data="accountTableData" style="width: 100%" @row-click="handleRowClick" ref="accountTable"
      :row-key="getRowKeys" :expand-row-keys="expands">
      <el-table-column type="expand">
        <template #default="scope">
          <BookTable :account="scope.row.id" :cellStyle="cellStyle" :showBalance="true"
            @bill-deleted="handleBillChanged" @bill-updated="handleBillChanged"></BookTable>
        </template>
      </el-table-column>

      <el-table-column prop="name" label="账户"></el-table-column>

      <el-table-column label="账户名称">
        <template #default="scope">
          <el-button link @click.stop="handleEditAccountName(scope.$index, scope.row)">
            修改名称
          </el-button>
        </template>
      </el-table-column>

      <el-table-column prop="type" label="类型"></el-table-column>
      <el-table-column label="金额" align="right" class-name="money-cell">
        <template #default="scope">{{ formatMoney(scope.row.balance) }}</template>
      </el-table-column>
    </el-table>

    <el-pagination :hide-on-single-page="true" background layout="prev, pager, next" :total="totalPage"
      :page-size="pageSize" :current-page="currentPage" @current-change="handlePage">
    </el-pagination>

    <br />

    <el-form ref="accountForm" :model="accountForm" :inline="true" class="demo-form-inline" :rules="rules">
      <el-form-item label="账户名称" prop="name">
        <el-input v-model="accountForm.name" placeholder="请输入账户名称"></el-input>
      </el-form-item>

      <el-form-item label="账户类型" prop="type">
        <el-select v-model="accountForm.type" placeholder="请选择" default-first-option style="width: 80px">
          <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
          </el-option>
        </el-select>
      </el-form-item>

      <el-form-item label="初始金额" prop="amount">
        <el-input v-model.trim="accountForm.amount" placeholder="请输入金额"></el-input>
      </el-form-item>

      <el-form-item>
        <el-button @click="submitForm('accountForm')">提交</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script>
import BookTable from "../components/BookTable.vue";
import {
  UpdateAccountName,
  addAccount,
  getAccountCount,
  getAccountInfo_a,
} from "../tools/dbTools";
import { formatMoney } from "../tools/tools";

const pageSize = 15;

export default {
  name: "accountdetail",
  components: { BookTable },

  data() {
    const checkAmount = (rule, value, callback) => {
      if (value === 0 || value === "0") {
        return callback();
      }

      Number(value) || Number(value) === 0
        ? callback()
        : callback(new Error("请输入数字"));
    };

    return {
      accountTableData: [],
      totalPage: 0,
      currentPage: 1,
      pageSize,

      accountForm: {
        name: "",
        type: "",
        amount: 0,
      },

      selectoptions: [
        { value: "asset", label: "资产" },
        { value: "debt", label: "负债" },
      ],

      rules: {
        name: [{ required: true, message: "请输入账户名称", trigger: "blur" }],
        amount: [
          { required: true, message: "请输入金额", trigger: "blur" },
          { validator: checkAmount, trigger: "blur" },
        ],
        type: [{ required: true, message: "请选择账户类型", trigger: "blur" }],
      },

      cellStyle: { padding: 0, background: "#F0FFFF" },
      expands: [],
    };
  },

  methods: {
    // 金额统一显示两位小数（位数不足补 0）
    formatMoney,

    getRowKeys(row) {
      return row.id;
    },

    async fetchTotal() {
      const row = await getAccountCount();
      this.totalPage = row ? row.count : 0;
    },

    async fetchAccountTable(page = this.currentPage) {
      const offset = (page - 1) * this.pageSize;
      this.currentPage = page;
      this.accountTableData = await getAccountInfo_a(this.pageSize, offset);
    },

    async refreshCurrentPage() {
      await this.fetchTotal();

      const maxPage = Math.max(1, Math.ceil(this.totalPage / this.pageSize));
      if (this.currentPage > maxPage) {
        this.currentPage = maxPage;
      }

      await this.fetchAccountTable(this.currentPage);
    },

    async reloadFirstPage() {
      this.currentPage = 1;
      await this.fetchTotal();
      await this.fetchAccountTable(1);
    },

    handlePage(value) {
      this.fetchAccountTable(value);
    },

    async handleEditAccountName(index, row) {
      try {
        const { value } = await this.$prompt(
          "请输入 " + row.name + " 的新账户名称",
          "提示",
          {
            confirmButtonText: "确定",
            cancelButtonText: "取消",
          }
        );

        await UpdateAccountName(value, row.id);
        row.name = value;

        this.$notify({
          type: "success",
          message: "修改成功",
        });
      } catch (error) {
        this.$notify({
          type: "info",
          message: "取消输入",
        });
      }
    },

    handleRowClick(row) {
      this.expands =
        this.expands.length && this.expands.includes(row.id) ? [] : [row.id];
    },

    submitForm(accountForm) {
      this.$refs[accountForm].validate(async (valid) => {
        if (!valid) {
          this.$notify({
            type: "error",
            message: "提交失败",
          });
          return;
        }

        await addAccount(
          this.accountForm.name,
          this.accountForm.amount,
          this.accountForm.type
        );

        this.$notify({
          type: "success",
          message: "添加成功",
        });

        this.accountForm.name = "";
        this.accountForm.type = "";
        this.accountForm.amount = 0;

        await this.reloadFirstPage();
      });
    },

    async handleBillChanged() {
      await this.refreshCurrentPage();
    },
  },

  created() {
    this.reloadFirstPage();
  },
};
</script>

<style scoped>
/* 金额单元格：等宽数字，使小数点/小数部分在竖直方向对齐 */
:deep(.money-cell) {
  font-variant-numeric: tabular-nums;
}
</style>