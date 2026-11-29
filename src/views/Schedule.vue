<template>
    <div>
        <el-form ref="schedule" :model="schedule" :rules="rules" label-width="110px">
            <el-col>
                <el-form-item label="创建日期" prop="createDate">
                    <el-date-picker v-model="schedule.createDate" type="datetime" value-format="YYYY-MM-DD HH:mm:ss"
                        placeholder="选择日期" style="width: 220px" />
                </el-form-item>
            </el-col>

            <el-col>
                <el-form-item label="周期" prop="round">
                    <el-select v-model="schedule.round" placeholder="请选择周期" style="width: 220px"
                        @change="handleRoundChange">
                        <el-option v-for="item in roundOptions" :key="item.value" :label="item.label"
                            :value="item.value" />
                    </el-select>
                </el-form-item>
            </el-col>

            <el-col v-if="showRoundDays">
                <el-form-item label="日期" prop="days">
                    <el-select v-model="schedule.days" placeholder="请选择日期" style="width: 220px">
                        <el-option v-for="item in daysOptions" :key="item.value" :label="item.label"
                            :value="item.value" />
                    </el-select>
                </el-form-item>
            </el-col>

            <el-col v-if="showExpectDate">
                <el-form-item prop="expectDate">
                    <template #label>
                        <span>{{ expectLabel }}</span>
                        <el-button v-if="schedule.round === 'custom'" link type="primary" class="help-icon-btn"
                            @click="dialogStartDateHelp = true">
                            <el-icon>
                                <QuestionFilled />
                            </el-icon>
                        </el-button>
                    </template>

                    <el-date-picker v-model="schedule.expectDate" type="date" value-format="YYYY-MM-DD"
                        placeholder="选择日期" style="width: 220px" />
                </el-form-item>
            </el-col>

            <template v-if="showCustomRuleFields">
                <el-col>
                    <el-form-item label="自定义周期" required>
                        <div class="inline-form">
                            <el-form-item prop="customInterval" class="inline-item">
                                <el-input-number v-model="schedule.customInterval" :min="1" :step="1"
                                    controls-position="right" style="width: 130px" placeholder="间隔值" />
                            </el-form-item>

                            <el-form-item prop="customUnit" class="inline-item">
                                <el-select v-model="schedule.customUnit" placeholder="单位" style="width: 140px">
                                    <el-option v-for="item in customUnitOptions" :key="item.value" :label="item.label"
                                        :value="item.value" />
                                </el-select>
                            </el-form-item>
                        </div>
                    </el-form-item>
                </el-col>

                <el-col>
                    <el-form-item label="延迟天数" prop="customOffsetDays">
                        <el-input-number v-model="schedule.customOffsetDays" :min="0" :step="1"
                            controls-position="right" style="width: 220px" placeholder="默认 0" />
                    </el-form-item>
                </el-col>

            </template>

            <template v-if="showQuarterMonthDayFields">
                <el-col>
                    <el-form-item label="季度规则" required>
                        <div class="inline-form">
                            <el-form-item prop="quarterMonthOfQuarter" class="inline-item">
                                <el-select v-model="schedule.quarterMonthOfQuarter" placeholder="季度内第几个月"
                                    style="width: 160px">
                                    <el-option v-for="item in quarterMonthOptions" :key="item.value" :label="item.label"
                                        :value="item.value" />
                                </el-select>
                            </el-form-item>

                            <el-form-item prop="quarterDayOfMonth" class="inline-item">
                                <el-select v-model="schedule.quarterDayOfMonth" placeholder="该月第几号"
                                    style="width: 140px">
                                    <el-option v-for="item in monthDaysOptions" :key="item.value" :label="item.label"
                                        :value="item.value" />
                                </el-select>
                            </el-form-item>
                        </div>
                    </el-form-item>
                </el-col>
            </template>

            <el-col v-if="showQuarterDayFields">
                <el-form-item label="季度第几天" prop="quarterDayOfQuarter">
                    <el-input-number v-model="schedule.quarterDayOfQuarter" :min="1" :max="92" :step="1"
                        controls-position="right" style="width: 220px" placeholder="请输入 1-92" />
                </el-form-item>
            </el-col>

            <template v-if="showMonthAfterDayFields">
                <el-col>
                    <el-form-item label="每月规则" required>
                        <div class="inline-form">
                            <el-form-item prop="monthAfterAnchorDay" class="inline-item">
                                <el-select v-model="schedule.monthAfterAnchorDay" placeholder="每月几号之后"
                                    style="width: 160px">
                                    <el-option v-for="item in monthDaysOptions" :key="item.value" :label="item.label"
                                        :value="item.value" />
                                </el-select>
                            </el-form-item>

                            <el-form-item prop="monthAfterOffsetDays" class="inline-item">
                                <el-input-number v-model="schedule.monthAfterOffsetDays" :min="1" :step="1"
                                    controls-position="right" style="width: 140px" placeholder="之后第几天" />
                            </el-form-item>
                        </div>
                    </el-form-item>
                </el-col>
            </template>

            <el-col :span="16">
                <el-form-item prop="project" label="计划">
                    <el-col :span="16">
                        <el-input type="textarea" :rows="3" placeholder="请输入内容" v-model="schedule.project" />
                    </el-col>
                </el-form-item>

                <el-form-item>
                    <el-button type="primary" @click="onSave('schedule')">保存</el-button>
                </el-form-item>
            </el-col>
        </el-form>

        <el-table :data="scheduleTableData" style="width: 100%" @row-click="handleRowClick" ref="scheduleTable">
            <el-table-column type="expand">
                <template v-slot="props">
                    <el-table :data="props.row.handleinfo" row-class-name="nestingrow">
                        <el-table-column prop="handledate" label="完成日期" />
                        <el-table-column prop="comment" label="备注" />
                    </el-table>
                </template>
            </el-table-column>

            <el-table-column prop="createdf" label="创建日期" width="120" />
            <el-table-column prop="content" label="日程" :show-overflow-tooltip="true" />
            <el-table-column prop="roundf" label="周期" width="120" />
            <el-table-column prop="datef" label="规则说明" min-width="220" :show-overflow-tooltip="true" />

            <el-table-column label="最近完成" width="120">
                <template v-slot="scope">
                    <el-button link type="primary" @click.stop="handleRound(scope.$index, scope.row)">
                        {{ scope.row.thisround }}
                    </el-button>
                </template>
            </el-table-column>

            <el-table-column label="状态" width="100">
                <template v-slot="scope">
                    <el-button link type="primary" @click.stop="handleStatus(scope.$index, scope.row)">
                        {{ status[scope.row.status] }}
                    </el-button>
                </template>
            </el-table-column>

            <el-table-column prop="finishedf" label="完成日期" width="120" />

            <el-table-column label="操作" width="100">
                <template v-slot="scope">
                    <el-button link type="primary" @click.stop="openEdit(scope.row)">
                        编辑
                    </el-button>
                </template>
            </el-table-column>
        </el-table>

        <el-pagination background layout="prev, pager, next" :total="totalPage" :page-size="13"
            @current-change="handlePage" />

        <el-dialog title="循环记录" :modal="false" v-model="dialogRound" width="20%" :before-close="handleClose">
            <el-input v-model="handleComment" placeholder="请输入备注" />
            <p>时间</p>
            <el-date-picker v-model="finshedDate" type="datetime" placeholder="请选择日期" value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 180px" />
            <template #footer>
                <span class="dialog-footer">
                    <el-button type="primary" @click="handleInfo">确 定</el-button>
                </span>
            </template>
        </el-dialog>

        <el-dialog title="状态" :modal="false" v-model="dialogVisible" width="20%" :before-close="handleClose">
            <el-select v-model="rowStatus" placeholder="请选择" @change="handleStatusChange" style="width: 180px">
                <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
            <p>时间</p>
            <el-date-picker v-model="finshedDate" type="datetime" placeholder="请选择日期" value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 180px" />
            <template #footer>
                <span class="dialog-footer">
                    <el-button type="primary" @click="updateSchedule">确 定</el-button>
                </span>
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

        <edit-schedule v-model="dialogEdit" :item="currentEditItem" @updated="handleUpdated" />
    </div>
</template>

<script>
import { ElMessage } from "element-plus";
import { QuestionFilled } from "@element-plus/icons-vue";
import {
    addSchedule,
    getTotalPage_schedule,
    updateSchedule_schedule,
    handleInfo_schedule,
    getTableData_schedule,
    getHandleInfo_schedule,
} from "../tools/dbTools";
import { dateFmt } from "../tools/tools";
import EditSchedule from "../components/EditSchedule.vue";

const pageSize = 13;

export default {
    name: "schedule",
    components: {
        EditSchedule,
        QuestionFilled
    },
    data() {
        const checkDays = (_rule, value, callback) => {
            if (this.showRoundDays) {
                if (value !== null && value !== undefined && value !== "") {
                    return callback();
                }
                return callback(new Error("请选择日期"));
            }
            return callback();
        };

        const checkExpectDate = (_rule, value, callback) => {
            if (this.showExpectDate) {
                if (value) {
                    return callback();
                }
                return callback(new Error("请选择日期"));
            }
            return callback();
        };

        const checkCustomInterval = (_rule, value, callback) => {
            if (this.showCustomRuleFields) {
                if (Number(value) > 0) {
                    return callback();
                }
                return callback(new Error("请输入大于 0 的整数"));
            }
            return callback();
        };

        const checkCustomUnit = (_rule, value, callback) => {
            if (this.showCustomRuleFields) {
                if (value) {
                    return callback();
                }
                return callback(new Error("请选择单位"));
            }
            return callback();
        };

        const checkCustomOffset = (_rule, value, callback) => {
            if (this.showCustomRuleFields) {
                if (value === null || value === undefined || value === "") {
                    return callback();
                }
                if (Number(value) >= 0) {
                    return callback();
                }
                return callback(new Error("请输入大于等于 0 的整数"));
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
                return callback(new Error("请输入 1-92 的整数"));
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
            schedule: {
                createDate: dateFmt("yyyy-MM-dd hh:mm:ss", new Date()),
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
                createDate: [{ required: true, message: "请选择日期", trigger: "blur" }],
                round: [{ required: true, message: "请选择周期", trigger: "change" }],
                days: [{ validator: checkDays, trigger: "change" }],
                expectDate: [{ validator: checkExpectDate, trigger: "change" }],
                project: [{ required: true, message: "请输入计划内容", trigger: "blur" }],
                customInterval: [{ validator: checkCustomInterval, trigger: "change" }],
                customUnit: [{ validator: checkCustomUnit, trigger: "change" }],
                customOffsetDays: [{ validator: checkCustomOffset, trigger: "change" }],
                quarterMonthOfQuarter: [{ validator: checkQuarterMonthOfQuarter, trigger: "change" }],
                quarterDayOfMonth: [{ validator: checkQuarterDayOfMonth, trigger: "change" }],
                quarterDayOfQuarter: [{ validator: checkQuarterDayOfQuarter, trigger: "change" }],
                monthAfterAnchorDay: [{ validator: checkMonthAfterAnchorDay, trigger: "change" }],
                monthAfterOffsetDays: [{ validator: checkMonthAfterOffsetDays, trigger: "change" }],
            },

            scheduleTableData: [],
            totalPage: 0,
            pageNum: 1,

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

            quarterMonthOptions: [
                { value: 1, label: "第1个月" },
                { value: 2, label: "第2个月" },
                { value: 3, label: "第3个月" },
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

            dialogVisible: false,
            dialogRound: false,
            dialogEdit: false,
            currentEditItem: null,

            finshedDate: dateFmt("yyyy-MM-dd hh:mm:ss", new Date()),
            rowStatus: "",
            rowIndex: "",
            tempRow: [],
            handleComment: null,

            status: {
                continuing: "进行中",
                finshed: "已完成",
                giveup: "已放弃",
            },

            statusOptions: [
                { value: "continuing", label: "进行中" },
                { value: "finshed", label: "已完成" },
                { value: "giveup", label: "已放弃" },
            ],

            roundLabel: {
                once: "一次",
                day: "每天",
                week: "每周",
                month: "每月",
                year: "每年",
                custom: "自定义",
                quarterMonthDay: "季度",
                quarterDay: "季度：自定义",
                monthAfterDay: "每月：自定义",
            },
            dialogStartDateHelp: false,
        };
    },

    methods: {
        resetFormValues() {
            this.schedule.createDate = dateFmt("yyyy-MM-dd hh:mm:ss", new Date());
            this.schedule.round = null;
            this.schedule.days = null;
            this.schedule.expectDate = null;
            this.schedule.project = "";
            this.schedule.customInterval = null;
            this.schedule.customUnit = "day";
            this.schedule.customOffsetDays = 0;
            this.schedule.quarterMonthOfQuarter = null;
            this.schedule.quarterDayOfMonth = null;
            this.schedule.quarterDayOfQuarter = null;
            this.schedule.monthAfterAnchorDay = null;
            this.schedule.monthAfterOffsetDays = null;

            this.showRoundDays = false;
            this.showExpectDate = false;
            this.showCustomRuleFields = false;
            this.showQuarterMonthDayFields = false;
            this.showQuarterDayFields = false;
            this.showMonthAfterDayFields = false;
            this.expectLabel = "预计日期";
            this.daysOptions = [];

            if (this.$refs.schedule) {
                this.$refs.schedule.clearValidate();
            }
        },

        resetDynamicFields() {
            this.schedule.days = null;
            this.schedule.expectDate = null;

            this.schedule.customInterval = null;
            this.schedule.customUnit = "day";
            this.schedule.customOffsetDays = 0;

            this.schedule.quarterMonthOfQuarter = null;
            this.schedule.quarterDayOfMonth = null;
            this.schedule.quarterDayOfQuarter = null;

            this.schedule.monthAfterAnchorDay = null;
            this.schedule.monthAfterOffsetDays = null;
        },

        updateFormUI(value) {
            this.expectLabel = value === "custom" ? "起始日期" : "预计日期";

            this.showRoundDays = value === "week" || value === "month";
            this.showExpectDate = value === "year" || value === "once" || value === "custom";
            this.showCustomRuleFields = value === "custom";

            this.showQuarterMonthDayFields = value === "quarterMonthDay";
            this.showQuarterDayFields = value === "quarterDay";
            this.showMonthAfterDayFields = value === "monthAfterDay";

            if (value === "week") {
                this.daysOptions = [
                    { value: 1, label: "周一" },
                    { value: 2, label: "周二" },
                    { value: 3, label: "周三" },
                    { value: 4, label: "周四" },
                    { value: 5, label: "周五" },
                    { value: 6, label: "周六" },
                    { value: 7, label: "周日" },
                ];
            } else if (value === "month") {
                this.daysOptions = Array.from({ length: 31 }, (_, i) => ({
                    value: i + 1,
                    label: `${i + 1}`,
                }));
            } else {
                this.daysOptions = [];
            }
        },

        handleRoundChange(value) {
            this.resetDynamicFields();
            this.updateFormUI(value);
        },

        async onSave(formName) {
            this.$refs[formName].validate(async (valid) => {
                if (!valid) return;

                try {
                    await addSchedule({
                        createDate: this.schedule.createDate,
                        content: this.schedule.project,
                        cycle: this.schedule.round,
                        expectDate: this.schedule.expectDate,
                        selectedDay: this.schedule.days,

                        quarterMonthOfQuarter: this.schedule.quarterMonthOfQuarter,
                        quarterDayOfMonth: this.schedule.quarterDayOfMonth,
                        quarterDayOfQuarter: this.schedule.quarterDayOfQuarter,

                        monthAfterAnchorDay: this.schedule.monthAfterAnchorDay,
                        monthAfterOffsetDays: this.schedule.monthAfterOffsetDays,

                        customInterval: this.schedule.customInterval,
                        customUnit: this.schedule.customUnit,
                        customOffsetDays: this.schedule.customOffsetDays,
                    });

                    ElMessage.success("日程已保存！");
                    this.pageNum = 1;
                    await this.getTotalPage();
                    await this.getTableData(pageSize, 0);
                    this.resetFormValues();
                } catch (err) {
                    ElMessage.error(`保存失败：${err.message || err}`);
                }
            });
        },

        async getTotalPage() {
            const row = await getTotalPage_schedule();
            this.totalPage = row.count;
        },

        handleRowClick(row) {
            this.$refs.scheduleTable.toggleRowExpansion(row);
        },

        handleStatus(index, row) {
            this.dialogVisible = true;
            this.rowIndex = index;
            this.tempRow = row;
            this.rowStatus = row.status;
        },

        handleClose(done) {
            done();
        },

        handleStatusChange(value) {
            this.rowStatus = value;
        },

        handleRound(index, row) {
            this.dialogRound = true;
            this.tempRow = row;
            this.rowIndex = index;
            this.finshedDate = dateFmt("yyyy-MM-dd hh:mm:ss", new Date());
        },

        async updateSchedule() {
            if (this.rowStatus && this.rowStatus !== "continuing") {
                await updateSchedule_schedule(this.rowStatus, this.finshedDate, this.tempRow.id);
                this.scheduleTableData[this.rowIndex].status = this.rowStatus;
                this.scheduleTableData[this.rowIndex].finishedf = this.finshedDate.substring(0, 10);
            }
            this.dialogVisible = false;
        },

        async handleInfo() {
            await handleInfo_schedule(this.tempRow.id, this.finshedDate, this.handleComment);

            this.scheduleTableData[this.rowIndex].handleinfo.push({
                handledate: this.finshedDate.substring(0, 10),
                comment: this.handleComment,
            });

            this.scheduleTableData[this.rowIndex].thisround = this.finshedDate.substring(0, 10);
            this.handleComment = null;
            this.dialogRound = false;
        },

        handlePage(value) {
            this.pageNum = value;
            this.getTableData(pageSize, (value - 1) * pageSize);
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

        getWeekLabel(day) {
            const map = {
                1: "周一",
                2: "周二",
                3: "周三",
                4: "周四",
                5: "周五",
                6: "周六",
                7: "周日",
            };
            return map[Number(day)] || String(day || "-");
        },

        getCustomUnitLabel(unit) {
            const map = {
                day: "天",
                week: "周",
                month: "月",
                quarter: "季度",
                year: "年",
            };
            return map[unit] || unit || "";
        },

        formatScheduleRule(row) {
            const cycle = row.rule_type || row.round || "once";
            const params = this.parseRuleParams(row.rule_params);
            const finaldate =
                row.finaldatef || (row.finaldate ? String(row.finaldate).substring(0, 10) : "");

            switch (cycle) {
                case "day":
                    return "每天";

                case "once":
                    return finaldate || "-";

                case "year":
                    return finaldate ? finaldate.substring(5, 10) : "-";

                case "week":
                    return this.getWeekLabel(row.datesign);

                case "month":
                    return row.datesign ? `${row.datesign}日` : "-";

                case "custom": {
                    const interval = params?.interval ?? (row.datesign ? Number(row.datesign) : null);
                    const unit = this.getCustomUnitLabel(params?.unit || "day");
                    const offsetDays = params?.offsetDays ?? 0;

                    let text = interval ? `每${interval}${unit}` : "自定义";
                    if (offsetDays > 0) {
                        text += `后${offsetDays}天`;
                    }
                    if (finaldate) {
                        text += `（起始：${finaldate}）`;
                    }
                    return text;
                }

                case "quarterMonthDay": {
                    const monthOfQuarter = params?.monthOfQuarter;
                    const dayOfMonth = params?.dayOfMonth;
                    if (monthOfQuarter && dayOfMonth) {
                        return `每季度第${monthOfQuarter}个月 ${dayOfMonth}日`;
                    }
                    return "季度规则";
                }

                case "quarterDay": {
                    const dayOfQuarter = params?.dayOfQuarter;
                    if (dayOfQuarter) {
                        return `每季度第${dayOfQuarter}天`;
                    }
                    return "季度自定义";
                }

                case "monthAfterDay": {
                    const anchorDay = params?.anchorDay;
                    const offsetDays = params?.offsetDays;
                    if (anchorDay && offsetDays) {
                        return `每月${anchorDay}日后第${offsetDays}天`;
                    }
                    return "每月自定义";
                }

                default:
                    return row.datesign || finaldate || "-";
            }
        },

        async getTableData(pageSize, page) {
            const result = await getTableData_schedule(pageSize, page);

            for (const row of result) {
                const hr = await getHandleInfo_schedule(row.id);
                row.handleinfo = hr || [];
                row.thisround = row.handledate || "未完成";

                const cycle = row.rule_type || row.round;
                row.roundf = this.roundLabel[cycle] || cycle || "-";
                row.datef = this.formatScheduleRule(row);
            }

            this.scheduleTableData = result;
        },

        openEdit(row) {
            this.currentEditItem = { ...row };
            this.dialogEdit = true;
        },

        async handleUpdated() {
            await this.getTotalPage();
            await this.getTableData(pageSize, (this.pageNum - 1) * pageSize);
        },
    },

    created() {
        this.getTotalPage();
        this.getTableData(pageSize, 0);
    },
};
</script>

<style scoped>
.el-dialog {
    min-height: 300px;
}

.el-table .nestingrow {
    background: #f0f9eb;
}

.inline-form {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
}

.inline-item {
    margin-bottom: 0;
}

.help-icon-btn {
    margin-left: 4px;
    padding: 0;
    min-height: auto;
    height: auto;
    vertical-align: middle;
}

.start-date-help p {
    margin: 0 0 10px 0;
    line-height: 1.7;
}

.start-date-help .help-title {
    font-weight: 600;
    margin-top: 8px;
}

.start-date-help .help-last {
    margin-top: 12px;
}
</style>