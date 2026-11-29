<template>
    <el-dialog title="编辑日程" :model-value="modelValue" width="720px" destroy-on-close @close="handleClose">
        <el-form ref="scheduleForm" :model="form" :rules="rules" label-width="120px">
            <el-form-item label="创建日期">
                <el-input v-model="form.createDate" readonly style="width: 240px" />
            </el-form-item>

            <el-form-item label="周期" prop="round">
                <el-select v-model="form.round" placeholder="请选择周期" style="width: 240px" @change="handleRoundChange">
                    <el-option v-for="item in roundOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item>

            <el-form-item v-if="showRoundDays" label="日期" prop="days">
                <el-select v-model="form.days" placeholder="请选择日期" style="width: 240px">
                    <el-option v-for="item in daysOptions" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>
            </el-form-item>

            <el-form-item v-if="showExpectDate" prop="expectDate">
                <template #label>
                    <span>{{ expectLabel }}</span>
                    <el-button v-if="form.round === 'custom'" link type="primary" class="help-icon-btn"
                        @click="dialogStartDateHelp = true">
                        <el-icon>
                            <QuestionFilled />
                        </el-icon>
                    </el-button>
                </template>

                <el-date-picker v-model="form.expectDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期"
                    style="width: 240px" />
            </el-form-item>

            <template v-if="showCustomRuleFields">
                <el-form-item label="自定义周期" required>
                    <div class="inline-form">
                        <el-form-item prop="customInterval" class="inline-item">
                            <el-input-number v-model="form.customInterval" :min="1" :step="1" controls-position="right"
                                style="width: 140px" />
                        </el-form-item>

                        <el-form-item prop="customUnit" class="inline-item">
                            <el-select v-model="form.customUnit" placeholder="单位" style="width: 140px">
                                <el-option v-for="item in customUnitOptions" :key="item.value" :label="item.label"
                                    :value="item.value" />
                            </el-select>
                        </el-form-item>
                    </div>
                </el-form-item>

                <el-form-item label="延迟天数" prop="customOffsetDays">
                    <el-input-number v-model="form.customOffsetDays" :min="0" :step="1" controls-position="right"
                        style="width: 240px" />
                </el-form-item>

            </template>

            <template v-if="showQuarterMonthDayFields">
                <el-form-item label="季度规则" required>
                    <div class="inline-form">
                        <el-form-item prop="quarterMonthOfQuarter" class="inline-item">
                            <el-select v-model="form.quarterMonthOfQuarter" placeholder="季度内第几个月" style="width: 170px">
                                <el-option label="第1个月" :value="1" />
                                <el-option label="第2个月" :value="2" />
                                <el-option label="第3个月" :value="3" />
                            </el-select>
                        </el-form-item>

                        <el-form-item prop="quarterDayOfMonth" class="inline-item">
                            <el-select v-model="form.quarterDayOfMonth" placeholder="该月第几号" style="width: 150px">
                                <el-option v-for="item in monthDaysOptions" :key="item.value" :label="item.label"
                                    :value="item.value" />
                            </el-select>
                        </el-form-item>
                    </div>
                </el-form-item>
            </template>

            <el-form-item v-if="showQuarterDayFields" label="季度第几天" prop="quarterDayOfQuarter">
                <el-input-number v-model="form.quarterDayOfQuarter" :min="1" :max="92" :step="1"
                    controls-position="right" style="width: 240px" />
            </el-form-item>

            <template v-if="showMonthAfterDayFields">
                <el-form-item label="每月规则" required>
                    <div class="inline-form">
                        <el-form-item prop="monthAfterAnchorDay" class="inline-item">
                            <el-select v-model="form.monthAfterAnchorDay" placeholder="每月几号之后" style="width: 170px">
                                <el-option v-for="item in monthDaysOptions" :key="item.value" :label="item.label"
                                    :value="item.value" />
                            </el-select>
                        </el-form-item>

                        <el-form-item prop="monthAfterOffsetDays" class="inline-item">
                            <el-input-number v-model="form.monthAfterOffsetDays" :min="1" :step="1"
                                controls-position="right" style="width: 150px" />
                        </el-form-item>
                    </div>
                </el-form-item>
            </template>

            <el-form-item label="计划" prop="project">
                <el-input v-model="form.project" type="textarea" :rows="3" />
            </el-form-item>
        </el-form>

        <template #footer>
            <el-button @click="handleClose">取消</el-button>
            <el-button type="primary" @click="handleSubmit">更新</el-button>
        </template>
    </el-dialog>
    <el-dialog title="什么是起始日期？" v-model="dialogStartDateHelp" width="520px">
        <div class="start-date-help">
            <p>起始日期是这条自定义周期规则的基准日，后续所有周期都会从这一天开始往后推算。</p>

            <p class="help-title">示例：</p>

            <p>1. 起始日期：1970-01-01，规则：每5天</p>
            <p>结果：1970-01-01、1970-01-06、1970-01-11</p>

            <p>2. 起始日期：1970-01-01，规则：每2周</p>
            <p>结果：1970-01-01、1970-01-15、1970-01-29</p>

            <p>3. 起始日期：1970-01-01，规则：每1月后5日</p>
            <p>结果：1970-01-06、1970-02-06、1970-03-06</p>

            <p class="help-last">注意：起始日期不是创建日期，而是周期计算的起点。</p>
        </div>

        <template #footer>
            <el-button type="primary" @click="dialogStartDateHelp = false">
                知道了
            </el-button>
        </template>
    </el-dialog>
</template>

<script>
import { ElMessage } from "element-plus";
import { QuestionFilled } from "@element-plus/icons-vue";
import { updateScheduleDetails } from "../tools/dbTools";

export default {
    name: "EditSchedule",
    components: {
        QuestionFilled,
    },
    props: {
        modelValue: {
            type: Boolean,
            default: false,
        },
        item: {
            type: Object,
            default: null,
        },
    },
    emits: ["update:modelValue", "updated"],

    data() {
        const checkDays = (_rule, value, callback) => {
            if (this.showRoundDays) {
                if (value !== null && value !== undefined && value !== "") return callback();
                return callback(new Error("请选择日期"));
            }
            return callback();
        };

        const checkExpectDate = (_rule, value, callback) => {
            if (this.showExpectDate) {
                if (value) return callback();
                return callback(new Error("请选择日期"));
            }
            return callback();
        };

        const checkCustomInterval = (_rule, value, callback) => {
            if (this.showCustomRuleFields) {
                if (Number(value) > 0) return callback();
                return callback(new Error("请输入大于 0 的整数"));
            }
            return callback();
        };

        const checkCustomUnit = (_rule, value, callback) => {
            if (this.showCustomRuleFields) {
                if (value) return callback();
                return callback(new Error("请选择单位"));
            }
            return callback();
        };

        const checkQuarterMonthOfQuarter = (_rule, value, callback) => {
            if (this.showQuarterMonthDayFields) {
                if (value) return callback();
                return callback(new Error("请选择季度内月份"));
            }
            return callback();
        };

        const checkQuarterDayOfMonth = (_rule, value, callback) => {
            if (this.showQuarterMonthDayFields) {
                if (value) return callback();
                return callback(new Error("请选择日期"));
            }
            return callback();
        };

        const checkQuarterDayOfQuarter = (_rule, value, callback) => {
            if (this.showQuarterDayFields) {
                const v = Number(value);
                if (v >= 1 && v <= 92) return callback();
                return callback(new Error("请输入 1~92 的整数"));
            }
            return callback();
        };

        const checkMonthAfterAnchorDay = (_rule, value, callback) => {
            if (this.showMonthAfterDayFields) {
                if (value) return callback();
                return callback(new Error("请选择基准日期"));
            }
            return callback();
        };

        const checkMonthAfterOffsetDays = (_rule, value, callback) => {
            if (this.showMonthAfterDayFields) {
                const v = Number(value);
                if (v > 0) return callback();
                return callback(new Error("请输入大于 0 的整数"));
            }
            return callback();
        };

        return {
            form: {
                createDate: "",
                round: null,
                days: null,
                expectDate: null,
                project: "",

                customInterval: null,
                customUnit: "day",
                customOffsetDays: 0,

                quarterMonthOfQuarter: null,
                quarterDayOfMonth: null,
                quarterDayOfQuarter: null,

                monthAfterAnchorDay: null,
                monthAfterOffsetDays: null,
            },

            rules: {
                round: [{ required: true, message: "请选择周期", trigger: "change" }],
                days: [{ validator: checkDays, trigger: "change" }],
                expectDate: [{ validator: checkExpectDate, trigger: "change" }],
                project: [{ required: true, message: "请输入计划内容", trigger: "blur" }],
                customInterval: [{ validator: checkCustomInterval, trigger: "change" }],
                customUnit: [{ validator: checkCustomUnit, trigger: "change" }],
                quarterMonthOfQuarter: [{ validator: checkQuarterMonthOfQuarter, trigger: "change" }],
                quarterDayOfMonth: [{ validator: checkQuarterDayOfMonth, trigger: "change" }],
                quarterDayOfQuarter: [{ validator: checkQuarterDayOfQuarter, trigger: "change" }],
                monthAfterAnchorDay: [{ validator: checkMonthAfterAnchorDay, trigger: "change" }],
                monthAfterOffsetDays: [{ validator: checkMonthAfterOffsetDays, trigger: "change" }],
            },

            roundOptions: [
                { value: "once", label: "一次" },
                { value: "day", label: "每天" },
                { value: "week", label: "每周" },
                { value: "month", label: "每月" },
                { value: "year", label: "每年" },
                { value: "custom", label: "自定义" },
                { value: "quarterMonthDay", label: "季度" },
                { value: "quarterDay", label: "季度：自定义" },
                { value: "monthAfterDay", label: "每月：自定义" },
            ],

            customUnitOptions: [
                { value: "day", label: "天" },
                { value: "week", label: "周" },
                { value: "month", label: "月" },
                { value: "quarter", label: "季度" },
                { value: "year", label: "年" },
            ],

            monthDaysOptions: Array.from({ length: 31 }, (_, i) => ({
                value: i + 1,
                label: `${i + 1}`,
            })),

            daysOptions: [],
            expectLabel: "预计日期",

            showRoundDays: false,
            showExpectDate: false,
            showCustomRuleFields: false,
            showQuarterMonthDayFields: false,
            showQuarterDayFields: false,
            showMonthAfterDayFields: false,
            dialogStartDateHelp: false,
        };
    },

    watch: {
        modelValue(val) {
            if (val) {
                this.initForm();
            }
        },
        item: {
            handler() {
                if (this.modelValue) {
                    this.initForm();
                }
            },
            deep: true,
        },
    },

    methods: {
        handleClose() {
            this.$emit("update:modelValue", false);
        },

        parseRuleParams(raw) {
            if (!raw) return null;
            if (typeof raw === "object") return raw;
            try {
                return JSON.parse(raw);
            } catch (_e) {
                return null;
            }
        },

        normalizeDateTime(value) {
            if (!value) return "";
            const text = String(value);
            return text.length >= 19 ? text.substring(0, 19) : text;
        },

        normalizeDate(value) {
            if (!value) return null;
            const text = String(value);
            return text.length >= 10 ? text.substring(0, 10) : text;
        },

        resetDynamicFields() {
            this.form.days = null;
            this.form.expectDate = null;

            this.form.customInterval = null;
            this.form.customUnit = "day";
            this.form.customOffsetDays = 0;

            this.form.quarterMonthOfQuarter = null;
            this.form.quarterDayOfMonth = null;
            this.form.quarterDayOfQuarter = null;

            this.form.monthAfterAnchorDay = null;
            this.form.monthAfterOffsetDays = null;
        },

        updateFormUI(cycle) {
            this.expectLabel = cycle === "custom" ? "起始日期" : "预计日期";

            this.showRoundDays = cycle === "week" || cycle === "month";
            this.showExpectDate = cycle === "year" || cycle === "once" || cycle === "custom";
            this.showCustomRuleFields = cycle === "custom";

            this.showQuarterMonthDayFields = cycle === "quarterMonthDay";
            this.showQuarterDayFields = cycle === "quarterDay";
            this.showMonthAfterDayFields = cycle === "monthAfterDay";

            if (cycle === "week") {
                this.daysOptions = [
                    { value: 1, label: "周一" },
                    { value: 2, label: "周二" },
                    { value: 3, label: "周三" },
                    { value: 4, label: "周四" },
                    { value: 5, label: "周五" },
                    { value: 6, label: "周六" },
                    { value: 7, label: "周日" },
                ];
            } else if (cycle === "month") {
                this.daysOptions = Array.from({ length: 31 }, (_, i) => ({
                    value: i + 1,
                    label: `${i + 1}`,
                }));
            } else {
                this.daysOptions = [];
            }
        },

        handleRoundChange(value) {
            const createDate = this.form.createDate;
            const project = this.form.project;

            this.resetDynamicFields();
            this.form.createDate = createDate;
            this.form.project = project;
            this.updateFormUI(value);
        },

        initForm() {
            if (!this.item) return;

            const cycle = this.item.rule_type || this.item.round || "once";
            const ruleParams = this.parseRuleParams(this.item.rule_params);

            this.form.createDate = this.normalizeDateTime(this.item.created || this.item.createdf);
            this.form.project = this.item.content || "";
            this.form.round = cycle;

            this.resetDynamicFields();
            this.updateFormUI(cycle);

            switch (cycle) {
                case "week":
                case "month":
                    if (this.item.datesign !== null && this.item.datesign !== undefined && this.item.datesign !== "") {
                        this.form.days = Number(this.item.datesign);
                    }
                    break;

                case "once":
                case "year":
                    this.form.expectDate = this.normalizeDate(this.item.finaldate || this.item.finaldatef);
                    break;

                case "custom": {
                    this.form.expectDate = this.normalizeDate(this.item.finaldate || this.item.finaldatef);

                    const interval = ruleParams?.interval;
                    const unit = ruleParams?.unit;
                    const offsetDays = ruleParams?.offsetDays;

                    if (interval != null && interval > 0) {
                        this.form.customInterval = Number(interval);
                        this.form.customUnit = unit || "day";
                        this.form.customOffsetDays = Number(offsetDays || 0);
                    } else {
                        const legacyDays = Number(this.item.datesign || 0);
                        if (legacyDays > 0) {
                            this.form.customInterval = legacyDays;
                            this.form.customUnit = "day";
                            this.form.customOffsetDays = 0;
                        }
                    }
                    break;
                }

                case "quarterMonthDay":
                    this.form.quarterMonthOfQuarter = ruleParams?.monthOfQuarter ?? null;
                    this.form.quarterDayOfMonth = ruleParams?.dayOfMonth ?? null;
                    break;

                case "quarterDay":
                    this.form.quarterDayOfQuarter = ruleParams?.dayOfQuarter ?? null;
                    break;

                case "monthAfterDay":
                    this.form.monthAfterAnchorDay = ruleParams?.anchorDay ?? null;
                    this.form.monthAfterOffsetDays = ruleParams?.offsetDays ?? null;
                    break;

                case "day":
                default:
                    break;
            }
        },

        async handleSubmit() {
            this.$refs.scheduleForm.validate(async (valid) => {
                if (!valid) return;

                try {
                    await updateScheduleDetails({
                        id: this.item.id,
                        content: this.form.project,
                        cycle: this.form.round,
                        expectDate: this.form.expectDate,
                        selectedDay: this.form.days,

                        quarterMonthOfQuarter: this.form.quarterMonthOfQuarter,
                        quarterDayOfMonth: this.form.quarterDayOfMonth,
                        quarterDayOfQuarter: this.form.quarterDayOfQuarter,

                        monthAfterAnchorDay: this.form.monthAfterAnchorDay,
                        monthAfterOffsetDays: this.form.monthAfterOffsetDays,

                        customInterval: this.form.customInterval,
                        customUnit: this.form.customUnit,
                        customOffsetDays: this.form.customOffsetDays,
                    });

                    ElMessage.success("日程已更新！");
                    this.$emit("updated");
                    this.handleClose();
                } catch (err) {
                    ElMessage.error(`更新失败：${err.message || err}`);
                }
            });
        },
    },
};
</script>

<style scoped>
.inline-form {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
}

.inline-item {
    margin-bottom: 0;
}

.form-tip {
    margin-left: 120px;
    margin-bottom: 18px;
}
</style>