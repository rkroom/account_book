<template>
  <el-tabs v-model="activeName">
    <!--支出-->
    <el-tab-pane label="支出" name="pay">
      <el-row v-if="quickButtons.length > 0" :gutter="20" style="margin-left: 10px;margin-bottom: 10px;">
        <el-button v-for="(button, index) in quickButtons" :key="index" :type="button.type" round
          @click="selectQuickButton(index)">
          {{ button.category }}
        </el-button>
      </el-row>
      <el-row v-if="quickAccountButtons.length > 0" :gutter="20" style="margin-left: 10px;margin-bottom: 10px;">
        <el-button v-for="(button, index) in quickAccountButtons" :key="index" :type="button.type" round
          @click="selectQuickAccountButton(index, button)">
          {{ button.name }}
        </el-button>
      </el-row>
      <el-form ref="detailform" :model="detailform" :inline="true" class="demo-form-inline" :rules="rules">
        <el-form-item label="分类" prop="category">
          <el-cascader :show-all-levels="false" :options="options" :clearable="true" :props="defaultParams"
            v-model="detailform.category" @change="handleChange" placeholder="请选择">
          </el-cascader>
        </el-form-item>
        <el-form-item label="账户" prop="account">
          <el-select v-model="detailform.account" placeholder="请选择" @change="handlePayAccountChange">
            <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="时间" prop="when">
          <el-date-picker v-model="detailform.when" type="datetime" placeholder="选择日期时间" format="HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss" class="bill-date-picker">
          </el-date-picker>
        </el-form-item>
        <el-form-item label="金额" prop="detailed">
          <el-input v-model.trim="detailform.detailed" placeholder="请输入金额"></el-input>
        </el-form-item>
        <el-form-item label="备注" prop="comment">
          <el-input v-model="detailform.comment" placeholder="请输入备注"></el-input>
        </el-form-item>
        <el-form-item style="width: 70px">
          <el-button @click="submitForm('detailform')">提交</el-button>
        </el-form-item>
      </el-form>
    </el-tab-pane>
    <!--收入-->
    <el-tab-pane label="收入" name="income">
      <el-form ref="incomeDetailForm" :model="incomeDetailForm" :inline="true" class="demo-form-inline" :rules="rules">
        <el-form-item label="分类" prop="category">
          <el-cascader :show-all-levels="false" :props="defaultParams" :options="incomeOptions" :clearable="true"
            v-model="incomeDetailForm.category" @change="handleChange" :expandTrigger="'hover'" placeholder="请选择">
          </el-cascader>
        </el-form-item>
        <el-form-item label="账户" prop="account">
          <el-select v-model="incomeDetailForm.account" placeholder="请选择">
            <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="时间" prop="when">
          <el-date-picker v-model="incomeDetailForm.when" type="datetime" placeholder="选择日期时间" format="HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss" class="bill-date-picker">
          </el-date-picker>
        </el-form-item>
        <el-form-item label="金额" prop="detailed">
          <el-input v-model.trim="incomeDetailForm.detailed" placeholder="请输入金额"></el-input>
        </el-form-item>
        <el-form-item label="备注" prop="comment">
          <el-input v-model="incomeDetailForm.comment" placeholder="请输入备注"></el-input>
        </el-form-item>
        <el-form-item style="width: 70px">
          <el-button @click="submitIncomeForm('incomeDetailForm')">提交</el-button>
        </el-form-item>
      </el-form>
    </el-tab-pane>
    <!--转账-->
    <el-tab-pane label="转账" name="transfer">
      <el-form ref="transferDetailForm" :model="transferDetailForm" :inline="true" class="demo-form-inline"
        :rules="rules">
        <el-form-item label="转出账户" prop="account">
          <el-select v-model="transferDetailForm.account" placeholder="请选择">
            <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="目标账户" prop="account">
          <el-select v-model="transferDetailForm.aimAccount" placeholder="请选择">
            <el-option v-for="item in selectoptions" :key="item.value" :label="item.label" :value="item.value">
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="时间" prop="when">
          <el-date-picker v-model="transferDetailForm.when" type="datetime" placeholder="选择日期时间" format="HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss" class="bill-date-picker">
          </el-date-picker>
        </el-form-item>
        <el-form-item label="金额" prop="detailed">
          <el-input v-model.trim="transferDetailForm.detailed" placeholder="请输入金额"></el-input>
        </el-form-item>
        <el-form-item label="备注" prop="comment">
          <el-input v-model="transferDetailForm.comment" placeholder="请输入备注"></el-input>
        </el-form-item>
        <el-form-item style="width: 60px">
          <el-button @click="submitTransferForm('transferDetailForm')">提交</el-button>
        </el-form-item>
      </el-form>
    </el-tab-pane>
  </el-tabs>
</template>


<script>
import { getCategory, getselectoptions_s, getAccountType_s, getselects, addBill, addTransfer, getLastBill, getMostFrequentType, getMostFrequentAccount } from '../tools/dbTools';

export default {
  name: "PayForm",
  data() {
    var checkdetailed = (rule, value, callback) => {
      Number(value) ? callback() : callback(new Error("请输入数字"));
    };
    return {
      quickButtons: [],
      quickAccountButtons: [],
      defaultParams: {
        expandTrigger: "hover",
        label: "name",
        value: "id",
        children: "children",
        lazy: true,
        lazyLoad(node, resolve) {
          // 根节点没有真实的分类 id。当 options 为空数组时，Element Plus 会
          // 主动调用 lazyLoad(undefined) 来初始化根层级，此时 node.data 是空对象，
          // node.data.id 为 undefined。若直接拿去查库，得到的是空数组，
          // 下拉就会长期显示「暂无数据」，表现为"收入分类偶尔无内容"。
          if (!node || node.root || !node.data || node.data.id === undefined) {
            resolve([]);
            return;
          }
          // 兜底：查询失败时也要 resolve，否则 node.loading 会一直为 true，
          // 该节点再也不会重新加载
          getCategory(node.data.id)
            .then((r) => resolve(r))
            .catch(() => resolve([]));
        },
      },
      detailform: {
        category: [],
        account: "",
        when: "",
        detailed: "",
        comment: null,
        categoryspecific: "",
        flow: "",
      },
      incomeDetailForm: {
        category: [],
        account: "",
        when: "",
        detailed: "",
        comment: null,
        categoryspecific: "",
        flow: "",
      },
      transferDetailForm: {
        account: [],
        aimAccount: "",
        when: "",
        detailed: "",
        comment: null,
        flow: "",
      },
      rules: {
        category: [{ required: true, message: "请选择类别", trigger: "blur" }],
        detailed: [
          { required: true, message: "请输入金额", trigger: "blur" },
          { validator: checkdetailed, trigger: "blur" },
        ],
        account: [{ required: true, message: "请选择账户", trigger: "blur" }],
        when: [{ required: true, message: "请选择时间", trigger: "blur" }],
      },
      options: [
        { id: 1, name: "食品酒水", children: [{ id: 1001, name: "早午晚餐" }] },
      ],
      // 初始值不能为空数组：Element Plus 的 cascader 在 options 为空且 lazy 时
      // 会走「懒加载根节点」分支（lazyLoad(undefined)），拿 undefined 查库得到空列表，
      // 于是下拉在没有数据前会显示「暂无数据」。这里与下面的 options 保持一致，
      // 先放一条真实种子数据占位，等 getselect("income") 返回后再整体替换。
      incomeOptions: [
        { id: 12, name: "职业收入", children: [{ id: 1051, name: "工资收入" }] },
      ],
      selectoptions: [],
      activeName: "pay",
      accountType: {},
    };
  },
  methods: {
    selectQuickButton(clickedIndex) {

      this.detailform.category = [this.quickButtons[clickedIndex]['pid'], this.quickButtons[clickedIndex]['id']];
      this.detailform.specificcategory = this.quickButtons[clickedIndex]['id']

      this.quickButtons = this.quickButtons.map((button, index) => {
        if (index === clickedIndex) {
          return { ...button, type: 'primary' };
        } else {
          return { ...button, type: '' };
        }
      })
    },
    selectQuickAccountButton(clickedIndex, clickedButton) {
      this.detailform.account = clickedButton.id
      this.quickAccountButtons = this.quickAccountButtons.map((button, index) => {
        if (index === clickedIndex) {
          return { ...button, type: 'primary' };
        } else {
          return { ...button, type: '' };
        }
      })
    },
    handlePayAccountChange(value) {
      const buttonIndex = this.quickAccountButtons.findIndex(button => button.id === value)
      if (buttonIndex !== -1) {
        this.quickAccountButtons = this.quickAccountButtons.map((button, index) => {
          if (index === buttonIndex) {
            return { ...button, type: 'primary' };
          } else {
            return { ...button, type: '' };
          }
        })
      } else {
        this.quickAccountButtons = this.quickAccountButtons.map((button, index) => {
          return { ...button, type: '' };
        })
      }
    },
    handleChange(value) {
      this.detailform.specificcategory = value[1];
      const buttonIndex = this.quickButtons.findIndex(button => button.id === value[1])
      if (buttonIndex !== -1) {
        this.quickButtons = this.quickButtons.map((button, index) => {
          if (index === buttonIndex) {
            return { ...button, type: 'primary' };
          } else {
            return { ...button, type: '' };
          }
        })
      } else {
        this.quickButtons = this.quickButtons.map((button, index) => {
          return { ...button, type: '' };
        })
      }
    },
    // 将添加的数据传递到账单显示组件
    sendRowdata() {

      getLastBill().then(r => { this.$bus.emit("appendTable", r) });

    },
    submitForm(detailform) {
      this.$refs[detailform].validate((valid) => {
        if (valid) {
          addBill(this.detailform.category[1],
            "consume",
            this.detailform.detailed,
            this.detailform.account,
            this.detailform.comment,
            this.detailform.when)
          this.sendRowdata()
          this.detailform.detailed = "";
          this.detailform.comment = "";
        } else {
          this.$notify({ type: "error", message: "提交失败" });
        }
      });
    },
    // 提交收入
    submitIncomeForm(incomeDetailForm) {
      this.$refs[incomeDetailForm].validate((valid) => {
        if (valid) {
          addBill(
            this.incomeDetailForm.category[1],
            "income",
            this.incomeDetailForm.detailed,
            this.incomeDetailForm.account,
            this.incomeDetailForm.comment,
            this.incomeDetailForm.when)
          this.sendRowdata()
          this.incomeDetailForm.detailed = "";
          this.incomeDetailForm.comment = "";
        } else {
          this.$notify({ type: "error", message: "提交失败" });
        }
      });
    },
    // 提交转账
    submitTransferForm(transferDetailForm) {
      this.$refs[transferDetailForm].validate((valid) => {
        if (valid) {
          addTransfer(
            this.transferDetailForm.detailed,
            this.transferDetailForm.account,
            this.transferDetailForm.aimAccount,
            this.transferDetailForm.comment,
            this.transferDetailForm.when,
          )
          this.sendRowdata()
          this.transferDetailForm.detailed = "";
        } else {
          this.$notify({ type: "error", message: "提交失败" });
        }
      });
    },
    getselectoptions() {
      return getselectoptions_s()
    },
    //获取账户类型，账户有资产账户和负债账户
    getAccountType() {
      return getAccountType_s()
    },
    getselect: async function (flow) {
      return getselects(flow)
    },
    getdata: function () {
      // 获取账户类型
      this.getselect("consume")
        .then((value) => {
          // 查询失败时不要用空值覆盖占位数据，否则会退回到「暂无数据」
          if (value && value.length) this.options = value;
        })
        .catch((e) => console.error(e));
      this.getselect("income")
        .then((value) => {
          if (value && value.length) this.incomeOptions = value;
        })
        .catch((e) => console.error(e));
      this.getselectoptions().then(r => { this.selectoptions = r })
      this.accountType = this.getAccountType();
    },
  },
  mounted: function () {
    this.getdata();
    //初始化快速选择按钮
    getMostFrequentType("consume").then((v) => {
      if (v.length > 0) {
        this.quickButtons = v.map(button => ({
          ...button,
          type: ''
        }))
      }
    });
    getMostFrequentAccount("consume").then((v) => {
      if (v.length > 0) {
        this.quickAccountButtons = v.map(button => ({
          ...button,
          type: ''
        }))
      }
    })
  },
};
</script>

<style scoped>
:deep(.el-input__inner) {
  height: 30px;
  width: 130px;
}

:deep(.el-form-item__content) {
  width: 150px;
}

/* 时间选择框宽度：Element Plus 默认 220px，而表单项内容区只有 150px，
   溢出的部分会盖住后面「金额」的标签。这里收回到 150px 与其它控件对齐，
   其余显示 / 输入行为保持 Element Plus 默认。

   必须写成 :deep()：el-date-picker 的根节点是 Fragment（ElPopper trigger 加
   teleport），Vue 无法给它注入 scoped id，非 :deep 的 scoped 选择器匹配不到。 */
:deep(.el-date-editor.bill-date-picker) {
  --el-date-editor-width: 150px;
  width: 150px;
  flex: none;
}

/* 默认内边距 1px 11px 偏宽，收紧后留出更多文字空间 */
:deep(.el-date-editor.bill-date-picker .el-input__wrapper) {
  padding: 1px 6px;
}

:deep(.el-date-editor.bill-date-picker .el-input__inner) {
  width: 100%;
  min-width: 0;
}

.el-form-item {
  height: 20px;
}

:deep(.el-button) {
  height: 30px;
  padding: 0px 15px;
  border-radius: 100px;
}
</style>