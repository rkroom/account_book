<template>
  <el-dialog v-model="visible" title="编辑账单" width="520px" append-to-body destroy-on-close>
    <div v-loading="loading">
      <el-form v-if="form" ref="billForm" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="类型">
          <el-tag :type="flowTagType">{{ flowLabel }}</el-tag>
        </el-form-item>

        <el-form-item v-if="!isTransfer" label="分类" prop="category">
          <el-cascader style="width: 100%" :show-all-levels="false" :options="options" :clearable="true"
            :props="defaultParams" v-model="form.category" placeholder="请选择">
          </el-cascader>
        </el-form-item>

        <el-form-item :label="isTransfer ? '转出账户' : '账户'" prop="account">
          <el-select style="width: 100%" v-model="form.account" placeholder="请选择">
            <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item v-if="isTransfer" label="目标账户" prop="aimAccount">
          <el-select style="width: 100%" v-model="form.aimAccount" placeholder="请选择">
            <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="时间" prop="when">
          <el-date-picker style="width: 100%" v-model="form.when" type="datetime" placeholder="选择日期时间"
            format="YYYY-MM-DD HH:mm:ss" value-format="YYYY-MM-DD HH:mm:ss">
          </el-date-picker>
        </el-form-item>

        <el-form-item label="金额" prop="detailed">
          <el-input v-model.trim="form.detailed" placeholder="请输入金额"></el-input>
        </el-form-item>

        <el-form-item label="备注" prop="comment">
          <el-input v-model="form.comment" placeholder="请输入备注"></el-input>
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
    </template>
  </el-dialog>
</template>

<script>
import {
  getBillById,
  getCategory,
  getselects,
  getselectoptions_s,
  updateBill,
  updateTransfer,
} from "../tools/dbTools";

export default {
  name: "EditBill",

  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
    billId: {
      type: [String, Number],
      default: null,
    },
  },

  emits: ["update:modelValue", "updated"],

  data() {
    const checkDetailed = (rule, value, callback) => {
      Number(value) ? callback() : callback(new Error("请输入数字"));
    };

    return {
      loading: false,
      saving: false,
      loadToken: 0,

      flow: "",
      form: null,
      options: [],
      selectoptions: [],

      defaultParams: {
        expandTrigger: "hover",
        label: "name",
        value: "id",
        children: "children",
        lazy: true,
        lazyLoad(node, resolve) {
          getCategory(node.data.id).then((r) => resolve(r));
        },
      },

      rules: {
        category: [{ required: true, message: "请选择类别", trigger: "blur" }],
        account: [{ required: true, message: "请选择账户", trigger: "blur" }],
        aimAccount: [{ required: true, message: "请选择目标账户", trigger: "blur" }],
        when: [{ required: true, message: "请选择时间", trigger: "blur" }],
        detailed: [
          { required: true, message: "请输入金额", trigger: "blur" },
          { validator: checkDetailed, trigger: "blur" },
        ],
      },
    };
  },

  computed: {
    visible: {
      get() {
        return this.modelValue;
      },
      set(val) {
        this.$emit("update:modelValue", val);
      },
    },

    isTransfer() {
      return this.flow === "transfer";
    },

    flowLabel() {
      const labels = { consume: "支出", income: "收入", transfer: "转账" };
      return labels[this.flow] || "";
    },

    flowTagType() {
      const types = { consume: "danger", income: "success", transfer: "warning" };
      return types[this.flow] || "info";
    },
  },

  watch: {
    modelValue(val) {
      if (val) {
        this.loadBill();
      }
    },
    billId() {
      if (this.modelValue) {
        this.loadBill();
      }
    },
  },

  methods: {
    async loadBill() {
      if (this.billId === null || this.billId === undefined) return;

      // 防止快速切换账单时旧请求覆盖新数据
      const token = ++this.loadToken;
      this.loading = true;
      this.form = null;
      this.flow = "";

      try {
        const bill = await getBillById(this.billId);
        if (token !== this.loadToken) return;

        if (!bill) {
          this.$notify({ type: "error", message: "未找到该账单" });
          this.visible = false;
          return;
        }

        this.flow = bill.flow;
        const selectOptions = await getselectoptions_s();

        if (bill.flow === "transfer") {
          if (token !== this.loadToken) return;
          this.options = [];
          this.selectoptions = selectOptions;
          this.form = {
            account: bill.account_info_id,
            aimAccount: bill.aim_account_id,
            when: this.normalizeWhen(bill.when_time),
            detailed: bill.detailed,
            comment: bill.comment,
          };
        } else {
          const categoryOptions = await this.getCategoryOptions(
            bill.flow,
            bill.parent_category_id
          );
          if (token !== this.loadToken) return;

          this.options = categoryOptions;
          this.selectoptions = selectOptions;
          this.form = {
            category:
              bill.parent_category_id != null && bill.types_id != null
                ? [bill.parent_category_id, bill.types_id]
                : [],
            account: bill.account_info_id,
            when: this.normalizeWhen(bill.when_time),
            detailed: bill.detailed,
            comment: bill.comment,
          };
        }
      } catch (error) {
        if (token !== this.loadToken) return;
        console.error(error);
        this.$notify({ type: "error", message: "读取账单失败" });
        this.visible = false;
      } finally {
        if (token === this.loadToken) {
          this.loading = false;
        }
      }
    },

    // 分类级联选择器是懒加载的，编辑回显前先把二级节点载入
    async getCategoryOptions(flow, parentCategoryId) {
      const list = await getselects(flow);
      if (parentCategoryId === undefined || parentCategoryId === null) return list;

      const parent = list.find((item) => item.id === parentCategoryId);
      if (parent && (!parent.children || parent.children.length === 0)) {
        try {
          parent.children = (await getCategory(parentCategoryId)) || [];
        } catch (error) {
          console.error(error);
        }
      }
      return list;
    },

    // 统一时间格式为 YYYY-MM-DD HH:mm:ss，便于日期选择器回显
    normalizeWhen(value) {
      if (!value) return "";
      const text = String(value);
      const match = text.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?/);
      if (match) return `${match[1]} ${match[2]}${match[3] || ":00"}`;
      return text;
    },

    submitForm() {
      if (!this.form) return;

      this.$refs.billForm.validate(async (valid) => {
        if (!valid) {
          this.$notify({ type: "error", message: "请检查表单内容" });
          return;
        }

        this.saving = true;
        try {
          if (this.isTransfer) {
            await updateTransfer(
              this.billId,
              this.form.detailed,
              this.form.account,
              this.form.aimAccount,
              this.form.comment,
              this.form.when
            );
          } else {
            await updateBill(
              this.billId,
              this.form.category[1],
              this.flow,
              this.form.detailed,
              this.form.account,
              this.form.comment,
              this.form.when
            );
          }

          this.$notify({ type: "success", message: "修改成功" });
          this.visible = false;
          this.$emit("updated");
        } catch (error) {
          console.error(error);
          this.$notify({ type: "error", message: "修改失败" });
        } finally {
          this.saving = false;
        }
      });
    },
  },
};
</script>
