let db = window.electronAPI.db

db.asyncAll = function (sql: string, params: Array<string>) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err: Error, data: any) => {
      if (err) {
        reject(err);
      } else {
        resolve(data);
      }
    });
  });
};

db.asyncGet = function (sql: string, params: Array<string>) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err: Error, data: any) => {
      if (err) {
        reject(err);
      } else {
        resolve(data);
      }
    });
  });
};

db.asyncEach = function (sql: string, params: Array<string>, action: any) {
  return new Promise(function (resolve, reject) {
    db.serialize(function () {
      db.each(sql, params, function (err: Error, row: any) {
        if (err) reject("Read error: " + err.message);
        else {
          if (row) {
            action(row);
          }
        }
      });
      db.get("", function (_err: Error, _row: any) {
        resolve(true);
      });
    });
  });
};

db.asyncRun = function (sql: string, params: Array<string>) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (this: any, err: Error) {
      if (err) {
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
};


function getCategory(parent_category_id: Number | string): any {
  return db.asyncAll(
    `select id,specific_category as name,'leaf'leaf from books_account_category_specific where parent_category_id = ?`,
    [parent_category_id])

}

async function getselectoptions_s() {
  let selectoptions: any = [];
  await db.asyncEach(`select * from books_account_info`, [], (row: any) => {
    let option = { value: 1, label: "default" };
    option.value = row.id;
    option.label = row.name;
    selectoptions.push(option);
  })
  return selectoptions
}

function getAccountType_s() {
  let accountTypes: any = {};
  db.each(`select * from books_account_info`, [], (err: Error, row: any) => {
    if (err) {
      throw err;
    }
    accountTypes[row.id] = row.type;
  });
  return accountTypes;
}

async function getselects(flow: any) {
  let rows = await db.asyncAll(
    `select id,first_level as name from books_account_category_first where flow_sign = ?`,
    [flow]
  );
  return rows;
}

function addBill(category: any, flow: any, detailed: any, account: any, comment: any, time: any) {
  db.run(
    `INSERT INTO books_account_book(types_id,flow,detailed,account_info_id,comment,when_time) values (?,?,?,?,?,?)`,
    [
      category,
      flow,
      detailed,
      account,
      comment,
      time,
    ]
  );
}

function addTransfer(detailed: any, account: any, aimAccount: any, comment: any, when: any) {
  db.run(
    `INSERT INTO books_account_book(flow,detailed,account_info_id,aim_account_id,comment,when_time) values (?,?,?,?,?,?)`,
    [
      "transfer",
      detailed,
      account,
      aimAccount,
      comment,
      when,
    ]
  );
}

function getBillById(id: Number | string) {
  return db.asyncGet(
    `SELECT b.id,
            b.types_id,
            b.flow,
            b.detailed,
            b.account_info_id,
            b.aim_account_id,
            b.comment,
            b.when_time,
            s.parent_category_id
     FROM books_account_book AS b
     LEFT JOIN books_account_category_specific AS s ON b.types_id = s.id
     WHERE b.id = ?`,
    [id])
}

function updateBill(id: Number | string, category: any, flow: any, detailed: any, account: any, comment: any, time: any) {
  return db.asyncRun(
    `UPDATE books_account_book
     SET types_id = ?, flow = ?, detailed = ?, account_info_id = ?, aim_account_id = NULL, comment = ?, when_time = ?
     WHERE id = ?`,
    [
      category,
      flow,
      detailed,
      account,
      comment,
      time,
      id,
    ])
}

function updateTransfer(id: Number | string, detailed: any, account: any, aimAccount: any, comment: any, when: any) {
  return db.asyncRun(
    `UPDATE books_account_book
     SET types_id = NULL, flow = 'transfer', detailed = ?, account_info_id = ?, aim_account_id = ?, comment = ?, when_time = ?
     WHERE id = ?`,
    [
      detailed,
      account,
      aimAccount,
      comment,
      when,
      id,
    ])
}

function getAccountNames() {
  let accountNames: any = {};
  db.each(`select * from books_account_info`, [], (err: Error, row: any) => {
    if (err) {
      throw err;
    }
    accountNames[row.id] = row.name;
  });
  return accountNames;
}


function deleteBill(id: Number) {
  db.run(`DELETE  From books_account_book where id = ?`, [id]);
}

async function gettotalpages(accountParam: any, categoryParam: any, selectedStartTime: any, selectedEndTime: any, flowParam: any) {

  const baseFrom = `
    from books_account_book as b 
    left join books_account_info as i on b.account_info_id = i.id 
    left join books_account_info as i2 on b.aim_account_id = i2.id 
    left join books_account_category_specific as s on b.types_id = s.id
  `;

  const whereClauses = [];
  const params = [];

  if (accountParam === "%") {
    whereClauses.push('b.account_info_id like ?');
    params.push(accountParam);
  } else {
    whereClauses.push('(b.account_info_id like ? or b.aim_account_id like ?)');
    params.push(accountParam, accountParam);
  }

  if (categoryParam === '%') {
    whereClauses.push('(b.types_id is null or b.types_id like ?)');
    params.push(categoryParam);
  } else {
    whereClauses.push('(b.types_id is not null and b.types_id like ?)');
    params.push(categoryParam);
  }

  whereClauses.push('b.when_time >= ?');
  params.push(selectedStartTime);

  whereClauses.push('b.when_time <= ?');
  params.push(selectedEndTime);

  whereClauses.push('b.flow like ?');
  params.push(flowParam);

  const finalSql = `select count(*) as count ${baseFrom} where ${whereClauses.join(' and ')}`;

  return await db.asyncGet(finalSql, params);
}

async function gettabledata_s(accountParam: any, categoryParam: any, selectedStartTime: any, selectedEndTime: any, flowParam: any, pageSize: any, page: any) {

  const baseSelect = `
    select 
      i.name as account,
      b.account_info_id as account_id, 
      case 
        when b.flow = 'consume' then '支出' 
        when b.flow = 'income' then '收入' 
        when b.flow = 'transfer' then '转账' 
      end as flow,
      i2.name as aim_account,
      b.aim_account_id,
      s.specific_category as category,
      b.comment,
      strftime('%Y-%m-%d %H:%M', b.when_time) as date, 
      b.detailed,
      b.flow as flowSign,
      b.id 
    from books_account_book as b 
    inner join books_account_info as i on b.account_info_id = i.id 
    left join books_account_info as i2 on b.aim_account_id = i2.id 
    left join books_account_category_specific as s on b.types_id = s.id
  `;

  const whereClauses = [];
  const params = [];

  if (accountParam !== "%") {
    whereClauses.push('(b.account_info_id = ? or b.aim_account_id = ?)');
    params.push(accountParam, accountParam);
  }

  if (categoryParam !== '%') {
    whereClauses.push('b.types_id = ?');
    params.push(categoryParam);
  }

  whereClauses.push('b.when_time >= ?');
  params.push(selectedStartTime);

  whereClauses.push('b.when_time <= ?');
  params.push(selectedEndTime);

  if (flowParam !== '%') {
    whereClauses.push('b.flow = ?');
    params.push(flowParam);
  }

  const whereStatement = whereClauses.length > 0 ? `where ${whereClauses.join(' and ')}` : '';

  const finalSql = `
    ${baseSelect}
    ${whereStatement}
    order by b.when_time desc 
    limit ?
    offset ?
  `;

  params.push(pageSize, page);

  return await db.asyncAll(finalSql, params);
}
// 导出专用：按筛选条件取出全部数据（不分页）
// 直接用 LIMIT -1（SQLite 中表示「不限制」）代替先 count 再取数的两次查询，
// 这样导出条数就是真实返回的行数，不会因为 count 与取数使用不同 WHERE 条件而对不上。
async function gettabledataForExport(
  accountParam: any,
  categoryParam: any,
  selectedStartTime: any,
  selectedEndTime: any,
  flowParam: any,
  withBalance = false
) {
  if (withBalance) {
    return await gettabledataWithBalance(
      accountParam,
      categoryParam,
      selectedStartTime,
      selectedEndTime,
      flowParam,
      -1,
      0
    );
  }

  return await gettabledata_s(
    accountParam,
    categoryParam,
    selectedStartTime,
    selectedEndTime,
    flowParam,
    -1,
    0
  );
}

function getCategoryName_s() {
  let categoryName: any = {};
  db.each(
    `SELECT id,specific_category from books_account_category_specific`,
    [],
    (err: Error, row: any) => {
      if (err) {
        throw err;
      }
      categoryName[row.id] = row.specific_category;
    }
  );
  return categoryName;
}

async function getAccountIDName(): Promise<AccountIDNanme> {
  return await db.asyncAll(`select id,name from books_account_info`, []);
}

async function getSelect_s() {
  return await db.asyncAll(
    `select id,first_level as name from books_account_category_first`
  );
}

function getLastBill() {
  return db.asyncGet(
    `SELECT * from books_account_book order by id desc limit 1`,
    [])
}

function UpdateAmount(amout: any, id: any) {
  db.run(`UPDATE books_account_info set amount = ? where id = ?`, [
    amout,
    id,
  ]);
}

function UpdateAccountName(name: any, id: any) {
  db.run(`UPDATE books_account_info set name = ? where id = ?`, [
    name,
    id,
  ]);

}

function addAccount(name: any, amount: any, type: any) {
  db.run(
    `INSERT INTO books_account_info(name,amount,type) values (?,?,?)`,
    [
      name,
      amount,
      type,
    ]
  );
}

function getAccountCount() {
  return db.asyncGet(
    `SELECT COUNT(id) as count from books_account_info`,
    [],
  );
}

function getAccountInfo_a(pageSize: any, page: any) {
  return db.asyncAll(
    `SELECT id,name,case when bai.type = 'asset' then '资产' when bai.type = 'debt' then '负债' end as type,cdetailed,idetailed,toutdetailed,tindetailed,amount,
    round((case when bai.type ='asset' then ifnull(idetailed,0)-ifnull(cdetailed,0)+ifnull(tindetailed,0)-ifnull(toutdetailed,0)+amount 
    when type = 'debt' then ifnull(cdetailed,0)-ifnull(idetailed,0)+ifnull(toutdetailed,0)-ifnull(tindetailed,0)-amount end),2) as balance FROM books_account_info as bai 
    LEFT JOIN (SELECT account_info_id,sum(detailed) as  cdetailed from books_account_book WHERE flow='consume' GROUP by account_info_id) as c on c.account_info_id = bai.id 
    left join (SELECT account_info_id,sum(detailed) as  idetailed from books_account_book WHERE flow='income' GROUP by account_info_id) as i on i.account_info_id = bai.id 
    left join (SELECT account_info_id,sum(detailed) as  toutdetailed from books_account_book WHERE flow='transfer' GROUP by account_info_id) as tout on tout.account_info_id = bai.id 
    left join (SELECT aim_account_id,sum(detailed) as  tindetailed from books_account_book WHERE flow='transfer' GROUP by aim_account_id) as tin on tin.aim_account_id = bai.id
    limit ? offset ?`,
    [pageSize, page]
  );
}

function getFirstLevelConsumeAnalysis_m(queryDate_start: any, queryDate_end: any) {
  return db.asyncAll(
    `SELECT round(sum(b.detailed),2) as value,f.first_level as name FROM books_account_book as b left JOIN 
  books_account_category_specific as s on b.types_id = s.id LEFT JOIN books_account_category_first as f on s.parent_category_id = f.id 
  WHERE flow="consume" AND when_time >= ? AND when_time <= ? GROUP BY parent_category_id`,
    [queryDate_start, queryDate_end]
  )
}

function totalBalance(type: any) {
  return db.asyncGet(`select round(sum(balance),2) as balance from (SELECT ifnull(idetailed,0)-ifnull(cdetailed,0)+ifnull(tindetailed,0)-ifnull(toutdetailed,0)+amount as balance FROM books_account_info as bai 
  LEFT JOIN (SELECT account_info_id,sum(detailed) as  cdetailed from books_account_book WHERE flow='consume' GROUP by account_info_id) as c on c.account_info_id = bai.id 
  left join (SELECT account_info_id,sum(detailed) as  idetailed from books_account_book WHERE flow='income' GROUP by account_info_id) as i on i.account_info_id = bai.id 
  left join (SELECT account_info_id,sum(detailed) as  toutdetailed from books_account_book WHERE flow='transfer' GROUP by account_info_id) as tout on tout.account_info_id = bai.id 
  left join (SELECT aim_account_id,sum(detailed) as  tindetailed from books_account_book WHERE flow='transfer' GROUP by aim_account_id) as tin on tin.aim_account_id = bai.id 
  WHERE bai.type = ?) `, [type])
}

function addFirstCategory(firstLevelName: any, flow: any) {
  db.run(
    `INSERT INTO books_account_category_first(first_level,flow_sign) values (?,?)`,
    [firstLevelName, flow]
  )
}

function addSpecificCategory(superiorLevel: any, specificLevel: any) {
  db.run(
    `INSERT INTO books_account_category_specific(parent_category_id,specific_category) values (?,?)`,
    [
      superiorLevel,
      specificLevel,
    ]
  );
}

async function getselectoptions_m() {
  // 获取一级分类
  let selectoptions: any = [];
  await db.asyncEach(`select * from books_account_category_first`, [], (row: any) => {
    let option = { value: 1, label: "default" };
    option.value = row.id;
    if (row.flow_sign == "consume") {
      option.label = row.first_level + "（支出）";
    } else {
      option.label = row.first_level + "（收入）";
    }
    selectoptions.push(option);
  })
  return selectoptions
}

function timeStatistics(flow: any, startTime: any, endTime: any) {
  return db.asyncGet(
    `SELECT round(sum(detailed),2) as amount FROM books_account_book WHERE flow = ? AND when_time > ? AND when_time < ?`,
    [flow, startTime, endTime])
}

async function getFirstLevelIdAndName_m() {
  let tmp: any = {};
  await db.asyncEach(
    `SELECT id,first_level FROM books_account_category_first`,
    [], (row: any) => {
      tmp[row.first_level] = row.id;
    }
  );
  return tmp;
}

function getFirstLevel_A() {
  return db.asyncAll(
    `SELECT id,first_level FROM books_account_category_first`,
    []
  )
}

function getSpecific_A(selectedOption: any, startTime: any, endTime: any) {
  return db.asyncAll(
    `SELECT s.id,s.specific_category,sum(b.detailed) as sum FROM (SELECT id,specific_category FROM books_account_category_specific where parent_category_id = ?) as s LEFT JOIN books_account_book as b on s.id = b.types_id WHERE b.when_time > ? AND when_time < ? GROUP by s.id`,
    [selectedOption, startTime, endTime])
}

function getSpecificIdandName_A() {
  return db.asyncAll(
    `SELECT id,specific_category FROM books_account_category_specific`,
    []
  );
}

function updateDiary(datetime: any, weather: any, title: any, content: any, diaryid: any) {
  db.run(
    `UPDATE diaries_diary_info SET diarydate = ?, weather = ?,title = ?, content = ? where id = ?`,
    [
      datetime,
      weather,
      title,
      content,
      diaryid,
    ]
  );
}

async function addDiary(datetime: any, weather: any, title: any, content: any) {
  db.run(
    `INSERT INTO diaries_diary_info(diarydate,weather,title,content) values (?,?,?,?)`,
    [
      datetime,
      weather,
      title,
      content,
    ]
  );
}

function getLastDiaryId() {
  return db.asyncGet(
    `SELECT id from diaries_diary_info order by id desc limit 1`, [])
}

function getTableData_listDiary(pageSize: any, page: any) {
  return db.asyncAll(
    `select *,strftime('%Y-%m-%d',diarydate) as diarydatef from diaries_diary_info order by diarydate desc limit ? offset ?`,
    [pageSize, page]
  );
}

function getTotalPage_listDiary() {
  return db.asyncGet(`SELECT COUNT(id) as count from diaries_diary_info`, [])
}

async function addProject(objective: any, goaldate: any, amount: any) {
  db.run(
    `INSERT INTO schemes_project_info(type,content,finaldate,amount,status) values (?,?,?,?,?)`,
    [
      "goal",
      objective,
      goaldate,
      amount,
      "continuing",
    ]
  );
}

function getLastProjectID() {
  return db.asyncGet(`select * from schemes_project_info WHERE type = 'goal' order by id desc limit 1`, [])
}

function getTableData_g(pageSize: any, page: any) {
  return db.asyncAll(
    `select *,strftime('%Y-%m-%d',created) as createdf,strftime('%Y-%m-%d',finaldate) as finaldatef,strftime('%Y-%m-%d',finished) as finishedf from schemes_project_info WHERE type = 'goal' order by status limit ? offset ?`,
    [pageSize, page])
}

function updateProject(rowStatus: any, finshedDate: any, id: any) {
  db.run(
    `UPDATE schemes_project_info SET status = ? ,finished = ? where id = ?`,
    [rowStatus, finshedDate, id]
  );
}

function getTotalPage_g() {
  return db.asyncGet(
    `SELECT COUNT(id) as count from schemes_project_info`,
    [])
}

function addYearSchedule(createDate: any, project: any, expectDate: any, round: any) {
  return addSchedule({
    createDate,
    content: project,
    cycle: round,
    expectDate,
  });
}

function addDaySchedule(createDate: any, project: any, round: any) {
  return addSchedule({
    createDate,
    content: project,
    cycle: round,
  });
}

function addMonthSchedule(createDate: any, project: any, round: any, days: any) {
  return addSchedule({
    createDate,
    content: project,
    cycle: round,
    selectedDay: days,
  });
}

function addCustomSchedule(
  createDate: any,
  project: any,
  expectDate: any,
  round: any,
  customDays: any
) {
  return addSchedule({
    createDate,
    content: project,
    cycle: round,
    expectDate,
    customInterval: Number(customDays),
    customUnit: "day",
    customOffsetDays: 0,
  });
}


// 读路径不触发迁移：老库没有 rule_type 时由调用方回退到 round 字段展示，
// 迁移只在真正写入日程时执行一次（见 ensureScheduleRuleColumns）。
async function getLastSchedule() {
  return db.asyncGet(
    `select *,strftime('%Y-%m-%d',created) as createdf
     from schemes_project_info
     WHERE type = 'schedule'
     order by id desc limit 1`,
    []
  );
}

async function getTotalPage_schedule() {
  return db.asyncGet(
    `SELECT COUNT(id) as count
     from schemes_project_info
     WHERE type = 'schedule'`,
    []
  );
}

function updateSchedule_schedule(rowStatus: any, finshedDate: any, id: any) {
  return db.asyncRun(
    `UPDATE schemes_project_info SET status = ? ,finished = ? where id = ?`,
    [rowStatus, finshedDate, id]
  );
}

function handleInfo_schedule(id: any, finshedDate: any, handleComment: any) {
  return db.asyncRun(
    `INSERT INTO schemes_handle_info(project_id,handledate,comment) values (?,?,?)`,
    [id, finshedDate, handleComment]
  );
}

async function getTableData_schedule(pageSize: any, page: any) {
  return db.asyncAll(
    `select 
        sh.id as shid,
        sp.*,
        strftime('%Y-%m-%d',sp.created) as createdf,
        strftime('%Y-%m-%d',sp.finaldate) as finaldatef,
        strftime('%Y-%m-%d',sp.finished) as finishedf,
        sh.id as shid,
        sh.handledate,
        sh.comment
      from schemes_project_info as sp
      LEFT join (
        select
          id,
          strftime('%Y-%m-%d',max(handledate)) as handledate,
          comment,
          project_id
        from schemes_handle_info
        GROUP by project_id
      ) as sh
      on sp.id = sh.project_id
      WHERE sp.type='schedule'
      ORDER by status
      LIMIT ? offset ?`,
    [pageSize, page]
  );
}

function getHandleInfo_schedule(id: any) {
  return db.asyncAll(
    `select id, strftime('%Y-%m-%d',handledate) as handledate, comment
     from schemes_handle_info
     where project_id = ?
     order by handledate DESC`,
    [id]
  );
}

function changeDbPassword(value: string) {
  return new Promise((resolve, reject) => {
    db.run(`PRAGMA rekey = '` + value + `'`, [], (err: any) => {
      if (err) {
        reject(false)
      }
      resolve(true)
    });
  })

}


async function importBillsFromExcel(sqlParams: Array<ExcelBillTuple>) {
  await db.asyncRun(`BEGIN TRANSACTION`);
  for (let param of sqlParams) {
    try {
      await db.asyncRun("INSERT INTO books_account_book(types_id,flow,detailed,account_info_id,aim_account_id,comment,when_time) values (?,?,?,?,?,?,?)", param)
    } catch (err) {
      await db.asyncRun(`ROLLBACK`)
      throw err
    }
  }
  await db.asyncRun(`COMMIT`)
  return true
}

function getMostFrequentType(flow: string, interval: number = -30, limit: number = 7) {
  return db.asyncAll(
    `WITH MaxDate as(
      SELECT max(when_time) as max_wt
       FROM books_account_book
       WHERE flow = ?
     ),
       TopValues as (
       SELECT types_id
       FROM books_account_book
       WHERE flow = ?
       AND when_time >= (SELECT date(max_wt, ?) FROM MaxDate)
       GROUP BY types_id
       ORDER BY COUNT(*) DESC
       LIMIT ?)
  SELECT s.specific_category category,s.id,s.parent_category_id pid
  from books_account_category_specific s
  JOIN TopValues t on s.id = t.types_id`, [flow, flow, `${interval} days`, limit])
}

function getMostFrequentAccount(flow: string, interval: number = -30, limit: number = 7) {
  return db.asyncAll(
    `WITH MaxDate as(
    SELECT max(when_time) as max_wt
     FROM books_account_book
     WHERE flow = ?
	 ),
     TopValues as (
     SELECT account_info_id
     FROM books_account_book
     WHERE flow = ?
     AND when_time >= (SELECT date(max_wt, ?) FROM MaxDate)
     GROUP BY account_info_id
     ORDER BY COUNT(*) DESC
     LIMIT ?)
SELECT a.name,a.id
from books_account_info a
JOIN TopValues t on a.id = t.account_info_id`, [
    flow,
    flow,
    `${interval} days`,
    limit]
  )
}

async function getFirstLevel(): Promise<CategoryFlow> {
  // 获取一级分类
  return db.asyncAll(`SELECT first_level,flow_sign FROM books_account_category_first`, [])
}

async function getCategoryInfo(): Promise<CategoryInfo> {
  return db.asyncAll(`
      SELECT f.first_level, s.specific_category, s.id
      FROM books_account_category_first AS f
      JOIN books_account_category_specific AS s
      ON s.parent_category_id = f.id;`, [])
}

async function gettabledataWithBalance(
  accountParam: any,
  categoryParam: any,
  selectedStartTime: any,
  selectedEndTime: any,
  flowParam: any,
  pageSize: any, //继续优化可考虑游标分页（when_time,id)
  page: any
) {
  // 这个函数设计给单账户视图使用（Account.vue）
  // 如果 accountParam = "%" ，余额语义不成立
  if (accountParam === "%") {
    throw new Error("gettabledataWithBalance 仅支持单账户查询，accountParam 不能为 '%'");
  }

  const pageMainWhere: string[] = [
    "b.account_info_id = ?",
    "b.when_time >= ?",
    "b.when_time <= ?",
  ];
  const pageMainParams: any[] = [
    accountParam,
    selectedStartTime,
    selectedEndTime,
  ];

  const pageAimWhere: string[] = [
    "b.aim_account_id = ?",
    "b.account_info_id <> ?", // 避免自己转给自己时在 page_rows 里重复展示
    "b.flow = 'transfer'",
    "b.when_time >= ?",
    "b.when_time <= ?",
  ];
  const pageAimParams: any[] = [
    accountParam,
    accountParam,
    selectedStartTime,
    selectedEndTime,
  ];

  if (categoryParam !== "%") {
    pageMainWhere.push("b.types_id = ?");
    pageMainParams.push(categoryParam);

    pageAimWhere.push("b.types_id = ?");
    pageAimParams.push(categoryParam);
  }

  let includeAimBranch = true;

  if (flowParam !== "%") {
    pageMainWhere.push("b.flow = ?");
    pageMainParams.push(flowParam);

    // aim_account_id 分支只可能命中 transfer
    if (flowParam !== "transfer") {
      includeAimBranch = false;
    }
  }

  let pageSourceSql = `
    SELECT
      b.id,
      b.types_id,
      b.flow,
      b.detailed,
      b.account_info_id,
      b.aim_account_id,
      b.comment,
      b.when_time
    FROM books_account_book b
    WHERE ${pageMainWhere.join(" AND ")}
  `;

  const pageParams: any[] = [...pageMainParams];

  if (includeAimBranch) {
    pageSourceSql += `
      UNION ALL
      SELECT
        b.id,
        b.types_id,
        b.flow,
        b.detailed,
        b.account_info_id,
        b.aim_account_id,
        b.comment,
        b.when_time
      FROM books_account_book b
      WHERE ${pageAimWhere.join(" AND ")}
    `;
    pageParams.push(...pageAimParams);
  }

  const finalSql = `
    WITH current_account AS (
      SELECT
        bi.id AS account_id,
        bi.type,
        bi.amount
      FROM books_account_info bi
      WHERE bi.id = ?
    ),

    page_source AS (
      ${pageSourceSql}
    ),

    page_rows AS (
      SELECT
        ps.id,
        ps.types_id,
        ps.flow,
        ps.detailed,
        ps.account_info_id,
        ps.aim_account_id,
        ps.comment,
        ps.when_time
      FROM page_source ps
      ORDER BY ps.when_time DESC, ps.id DESC
      LIMIT ?
      OFFSET ?
    ),

    ledger_raw AS (
      -- 当前账户作为主账户侧：收入 / 支出 / 转出
      SELECT
        b.id AS book_id,
        b.when_time,
        CASE
          WHEN ca.type = 'asset' AND b.flow = 'income' THEN b.detailed
          WHEN ca.type = 'asset' AND b.flow = 'consume' THEN -b.detailed
          WHEN ca.type = 'asset' AND b.flow = 'transfer' THEN -b.detailed
          WHEN ca.type = 'debt'  AND b.flow = 'income' THEN -b.detailed
          WHEN ca.type = 'debt'  AND b.flow = 'consume' THEN b.detailed
          WHEN ca.type = 'debt'  AND b.flow = 'transfer' THEN b.detailed
          ELSE 0
        END AS delta
      FROM books_account_book b
      INNER JOIN current_account ca
        ON b.account_info_id = ca.account_id
      WHERE b.when_time <= ?

      UNION ALL

      -- 当前账户作为转入侧：仅 transfer
      -- 这里不能排除 account_info_id = aim_account_id 的情况，
      -- 否则“自己转给自己”会错误地只记一边；保留后在 ledger 中会自然抵消为 0
      SELECT
        b.id AS book_id,
        b.when_time,
        CASE
          WHEN ca.type = 'asset' THEN b.detailed
          WHEN ca.type = 'debt'  THEN -b.detailed
          ELSE 0
        END AS delta
      FROM books_account_book b
      INNER JOIN current_account ca
        ON b.aim_account_id = ca.account_id
      WHERE b.flow = 'transfer'
        AND b.when_time <= ?
    ),

    ledger AS (
      SELECT
        lr.book_id,
        lr.when_time,
        SUM(lr.delta) AS delta
      FROM ledger_raw lr
      GROUP BY lr.book_id, lr.when_time
    ),

    base_balance AS (
      SELECT
        ROUND(
          CASE
            WHEN ca.type = 'asset' THEN ca.amount
            WHEN ca.type = 'debt'  THEN -ca.amount
            ELSE 0
          END,
          2
        ) AS base_balance
      FROM current_account ca
    ),

    running_balance AS (
      SELECT
        l.book_id,
        ROUND(
          bb.base_balance +
          SUM(l.delta) OVER (
            ORDER BY l.when_time, l.book_id
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
          ),
          2
        ) AS balance
      FROM ledger l
      CROSS JOIN base_balance bb
    )

    SELECT
      i.name AS account,
      pr.account_info_id AS account_id,
      CASE
        WHEN pr.flow = 'consume' THEN '支出'
        WHEN pr.flow = 'income' THEN '收入'
        WHEN pr.flow = 'transfer' THEN '转账'
      END AS flow,
      i2.name AS aim_account,
      pr.aim_account_id,
      s.specific_category AS category,
      pr.comment,
      strftime('%Y-%m-%d %H:%M', pr.when_time) AS date,
      pr.detailed,
      pr.flow AS flowSign,
      pr.id,
      rb.balance AS balance
    FROM page_rows pr
    INNER JOIN books_account_info i
      ON pr.account_info_id = i.id
    LEFT JOIN books_account_info i2
      ON pr.aim_account_id = i2.id
    LEFT JOIN books_account_category_specific s
      ON pr.types_id = s.id
    LEFT JOIN running_balance rb
      ON rb.book_id = pr.id
    ORDER BY pr.when_time DESC, pr.id DESC
  `;

  const params = [
    accountParam,      // current_account
    ...pageParams,     // page_source
    pageSize,
    page,
    selectedEndTime,   // ledger_raw 主账户侧
    selectedEndTime,   // ledger_raw 转入侧
  ];

  return await db.asyncAll(finalSql, params);
}

async function gettabledataWithDoubleBalance(
  accountParam: any,
  categoryParam: any,
  selectedStartTime: any,
  selectedEndTime: any,
  flowParam: any,
  pageSize: any,
  page: any
) {
  let pageSourceSql = "";
  const pageParams: any[] = [];

  // 1. 先构造当前页数据来源（只负责“当前页显示哪些记录”）
  if (accountParam === "%") {
    // 全量账单视图：不需要账户 OR 条件
    const whereClauses: string[] = [
      "b.when_time >= ?",
      "b.when_time <= ?",
    ];
    pageParams.push(selectedStartTime, selectedEndTime);

    if (categoryParam !== "%") {
      whereClauses.push("b.types_id = ?");
      pageParams.push(categoryParam);
    }

    if (flowParam !== "%") {
      whereClauses.push("b.flow = ?");
      pageParams.push(flowParam);
    }

    pageSourceSql = `
      SELECT
        b.id,
        b.types_id,
        b.flow,
        b.detailed,
        b.account_info_id,
        b.aim_account_id,
        b.comment,
        b.when_time
      FROM books_account_book b
      WHERE ${whereClauses.join(" AND ")}
    `;
  } else {
    // 单账户视图：拆成两段，避免 OR
    const mainWhere: string[] = [
      "b.account_info_id = ?",
      "b.when_time >= ?",
      "b.when_time <= ?",
    ];
    const mainParams: any[] = [
      accountParam,
      selectedStartTime,
      selectedEndTime,
    ];

    const aimWhere: string[] = [
      "b.aim_account_id = ?",
      "b.account_info_id <> ?", // 避免自己转给自己时当前页重复展示
      "b.flow = 'transfer'",
      "b.when_time >= ?",
      "b.when_time <= ?",
    ];
    const aimParams: any[] = [
      accountParam,
      accountParam,
      selectedStartTime,
      selectedEndTime,
    ];

    if (categoryParam !== "%") {
      mainWhere.push("b.types_id = ?");
      mainParams.push(categoryParam);

      aimWhere.push("b.types_id = ?");
      aimParams.push(categoryParam);
    }

    let includeAimBranch = true;

    if (flowParam !== "%") {
      mainWhere.push("b.flow = ?");
      mainParams.push(flowParam);

      // 转入侧只可能命中 transfer
      if (flowParam !== "transfer") {
        includeAimBranch = false;
      }
    }

    pageSourceSql = `
      SELECT
        b.id,
        b.types_id,
        b.flow,
        b.detailed,
        b.account_info_id,
        b.aim_account_id,
        b.comment,
        b.when_time
      FROM books_account_book b
      WHERE ${mainWhere.join(" AND ")}
    `;
    pageParams.push(...mainParams);

    if (includeAimBranch) {
      pageSourceSql += `
        UNION ALL
        SELECT
          b.id,
          b.types_id,
          b.flow,
          b.detailed,
          b.account_info_id,
          b.aim_account_id,
          b.comment,
          b.when_time
        FROM books_account_book b
        WHERE ${aimWhere.join(" AND ")}
      `;
      pageParams.push(...aimParams);
    }
  }

  const finalSql = `
    WITH page_source AS (
      ${pageSourceSql}
    ),

    page_rows AS (
      SELECT
        ps.id,
        ps.types_id,
        ps.flow,
        ps.detailed,
        ps.account_info_id,
        ps.aim_account_id,
        ps.comment,
        ps.when_time
      FROM page_source ps
      ORDER BY ps.when_time DESC, ps.id DESC
      LIMIT ?
      OFFSET ?
    ),

    -- 只取当前页实际涉及到的账户，避免给无关账户算余额
    accounts_needed AS (
      SELECT DISTINCT account_info_id AS account_id
      FROM page_rows
      WHERE account_info_id IS NOT NULL

      UNION

      SELECT DISTINCT aim_account_id AS account_id
      FROM page_rows
      WHERE aim_account_id IS NOT NULL
    ),

    -- 账户基础信息：类型 + 初始金额（转换成统一正负方向）
    account_base AS (
      SELECT
        bi.id AS account_id,
        bi.type,
        ROUND(
          CASE
            WHEN bi.type = 'asset' THEN bi.amount
            WHEN bi.type = 'debt'  THEN -bi.amount
            ELSE 0
          END,
          2
        ) AS base_balance
      FROM books_account_info bi
      INNER JOIN accounts_needed an
        ON an.account_id = bi.id
    ),

    -- 截止到 selectedEndTime 为止，所有这些账户相关的历史流水
    ledger_raw AS (
      -- 主账户侧：收入 / 支出 / 转出
      SELECT
        b.id AS book_id,
        b.when_time,
        ab.account_id,
        CASE
          WHEN ab.type = 'asset' AND b.flow = 'income' THEN b.detailed
          WHEN ab.type = 'asset' AND b.flow = 'consume' THEN -b.detailed
          WHEN ab.type = 'asset' AND b.flow = 'transfer' THEN -b.detailed
          WHEN ab.type = 'debt'  AND b.flow = 'income' THEN -b.detailed
          WHEN ab.type = 'debt'  AND b.flow = 'consume' THEN b.detailed
          WHEN ab.type = 'debt'  AND b.flow = 'transfer' THEN b.detailed
          ELSE 0
        END AS delta
      FROM books_account_book b
      INNER JOIN account_base ab
        ON ab.account_id = b.account_info_id
      WHERE b.when_time <= ?

      UNION ALL

      -- 转入侧：仅 transfer
      SELECT
        b.id AS book_id,
        b.when_time,
        ab.account_id,
        CASE
          WHEN ab.type = 'asset' THEN b.detailed
          WHEN ab.type = 'debt'  THEN -b.detailed
          ELSE 0
        END AS delta
      FROM books_account_book b
      INNER JOIN account_base ab
        ON ab.account_id = b.aim_account_id
      WHERE b.flow = 'transfer'
        AND b.aim_account_id IS NOT NULL
        AND b.when_time <= ?
    ),

    -- 同一条记录、同一账户的影响合并
    -- 自己转给自己这种极端情况会在这里自然抵消
    ledger AS (
      SELECT
        lr.book_id,
        lr.when_time,
        lr.account_id,
        SUM(lr.delta) AS delta
      FROM ledger_raw lr
      GROUP BY lr.book_id, lr.when_time, lr.account_id
    ),

    running_balance AS (
      SELECT
        l.book_id,
        l.account_id,
        ROUND(
          ab.base_balance +
          SUM(l.delta) OVER (
            PARTITION BY l.account_id
            ORDER BY l.when_time, l.book_id
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
          ),
          2
        ) AS balance
      FROM ledger l
      INNER JOIN account_base ab
        ON ab.account_id = l.account_id
    )

    SELECT
      i.name AS account,
      pr.account_info_id AS account_id,
      CASE
        WHEN pr.flow = 'consume' THEN '支出'
        WHEN pr.flow = 'income' THEN '收入'
        WHEN pr.flow = 'transfer' THEN '转账'
      END AS flow,
      i2.name AS aim_account,
      pr.aim_account_id,
      s.specific_category AS category,
      pr.comment,
      strftime('%Y-%m-%d %H:%M', pr.when_time) AS date,
      pr.detailed,
      pr.flow AS flowSign,
      pr.id,
      rb1.balance AS account_balance,
      rb2.balance AS aim_account_balance
    FROM page_rows pr
    INNER JOIN books_account_info i
      ON pr.account_info_id = i.id
    LEFT JOIN books_account_info i2
      ON pr.aim_account_id = i2.id
    LEFT JOIN books_account_category_specific s
      ON pr.types_id = s.id
    LEFT JOIN running_balance rb1
      ON rb1.book_id = pr.id
      AND rb1.account_id = pr.account_info_id
    LEFT JOIN running_balance rb2
      ON rb2.book_id = pr.id
      AND rb2.account_id = pr.aim_account_id
    ORDER BY pr.when_time DESC, pr.id DESC
  `;

  const params = [
    ...pageParams,
    pageSize,
    page,
    selectedEndTime,
    selectedEndTime,
  ];

  return await db.asyncAll(finalSql, params);
}

type ScheduleCycle =
  | "day"
  | "week"
  | "month"
  | "year"
  | "once"
  | "custom"
  | "quarterMonthDay"
  | "quarterDay"
  | "monthAfterDay";

type CustomIntervalUnit = "day" | "week" | "month" | "quarter" | "year";

interface AddSchedulePayload {
  createDate: string;
  content: string;
  cycle: ScheduleCycle;
  expectDate?: string | null;
  selectedDay?: number | string | null;

  quarterMonthOfQuarter?: number | null;
  quarterDayOfMonth?: number | null;
  quarterDayOfQuarter?: number | null;
  monthAfterAnchorDay?: number | null;
  monthAfterOffsetDays?: number | null;

  customInterval?: number | null;
  customUnit?: CustomIntervalUnit | null;
  customOffsetDays?: number | null;
}

// 迁移只在写入路径触发，并且整个进程生命周期只跑一次。
// 之前的实现每次读日程列表都会 PRAGMA + 全表 UPDATE（还会触发
// update_schemes_datetime_Trigger 改掉 updated），这里用缓存的 Promise 收敛为一次。
let scheduleRuleColumnsReady: Promise<void> | null = null;

function ensureScheduleRuleColumns() {
  if (!scheduleRuleColumnsReady) {
    scheduleRuleColumnsReady = migrateScheduleRuleColumns().catch((error) => {
      // 失败后允许下次写入重试，避免一次偶发错误让迁移永久失效
      scheduleRuleColumnsReady = null;
      throw error;
    });
  }
  return scheduleRuleColumnsReady;
}

async function migrateScheduleRuleColumns() {
  const columns: any[] = await db.asyncAll(`PRAGMA table_info('schemes_project_info')`, []);
  const names = new Set(columns.map((item) => item.name));

  if (!names.has("rule_type")) {
    await db.asyncRun(`ALTER TABLE schemes_project_info ADD COLUMN rule_type TEXT`, []);
  }

  if (!names.has("rule_params")) {
    await db.asyncRun(`ALTER TABLE schemes_project_info ADD COLUMN rule_params TEXT`, []);
  }

  await db.asyncRun(
    `UPDATE schemes_project_info
     SET rule_type = round
     WHERE rule_type IS NULL AND round IS NOT NULL`,
    []
  );
}

async function addSchedule(payload: AddSchedulePayload) {
  await ensureScheduleRuleColumns();

  const scheduleMap: Record<string, any> = {
    created: payload.createDate,
    type: "schedule",
    content: payload.content,
    status: "continuing",
    round: payload.cycle,
    rule_type: payload.cycle,
  };

  switch (payload.cycle) {
    case "once":
    case "year":
      if (!payload.expectDate) {
        throw new Error("请选择预计日期");
      }
      scheduleMap.finaldate = payload.expectDate;
      break;

    case "day":
      break;

    case "week":
    case "month":
      if (payload.selectedDay == null || payload.selectedDay === "") {
        throw new Error("请选择日期");
      }
      scheduleMap.datesign = String(payload.selectedDay);
      break;

    case "custom": {
      if (!payload.expectDate) {
        throw new Error("请选择起始日期");
      }
      if (!payload.customInterval || payload.customInterval <= 0) {
        throw new Error("请填写有效的间隔值");
      }
      if (!payload.customUnit) {
        throw new Error("请选择周期单位");
      }

      const offset = payload.customOffsetDays ?? 0;
      if (offset < 0) {
        throw new Error("延迟天数不能小于 0");
      }

      scheduleMap.finaldate = payload.expectDate;
      scheduleMap.rule_params = JSON.stringify({
        interval: payload.customInterval,
        unit: payload.customUnit,
        offsetDays: offset,
      });
      scheduleMap.datesign = null;
      break;
    }

    case "quarterMonthDay":
      if (
        payload.quarterMonthOfQuarter == null ||
        payload.quarterDayOfMonth == null
      ) {
        throw new Error("请填写季度内月份和日期");
      }
      scheduleMap.rule_params = JSON.stringify({
        monthOfQuarter: payload.quarterMonthOfQuarter,
        dayOfMonth: payload.quarterDayOfMonth,
      });
      break;

    case "quarterDay":
      if (
        payload.quarterDayOfQuarter == null ||
        payload.quarterDayOfQuarter <= 0
      ) {
        throw new Error("请填写季度第几天");
      }
      scheduleMap.rule_params = JSON.stringify({
        dayOfQuarter: payload.quarterDayOfQuarter,
      });
      break;

    case "monthAfterDay":
      if (
        payload.monthAfterAnchorDay == null ||
        payload.monthAfterOffsetDays == null ||
        payload.monthAfterOffsetDays <= 0
      ) {
        throw new Error("请填写有效的每月规则");
      }
      scheduleMap.rule_params = JSON.stringify({
        anchorDay: payload.monthAfterAnchorDay,
        offsetDays: payload.monthAfterOffsetDays,
      });
      break;

    default:
      throw new Error(`不支持的周期类型: ${payload.cycle}`);
  }

  const columns = Object.keys(scheduleMap).join(", ");
  const placeholders = Object.keys(scheduleMap).map(() => "?").join(", ");
  const values = Object.values(scheduleMap);

  return db.asyncRun(
    `INSERT INTO schemes_project_info (${columns}) VALUES (${placeholders})`,
    values
  );
}

interface UpdateSchedulePayload {
  id: number | string;
  content: string;
  cycle: ScheduleCycle;
  expectDate?: string | null;
  selectedDay?: number | string | null;

  quarterMonthOfQuarter?: number | null;
  quarterDayOfMonth?: number | null;
  quarterDayOfQuarter?: number | null;
  monthAfterAnchorDay?: number | null;
  monthAfterOffsetDays?: number | null;

  customInterval?: number | null;
  customUnit?: CustomIntervalUnit | null;
  customOffsetDays?: number | null;
}

async function updateScheduleDetails(payload: UpdateSchedulePayload) {
  await ensureScheduleRuleColumns();

  const updates: Record<string, any> = {
    content: payload.content,
    round: payload.cycle,
    rule_type: payload.cycle,
    finaldate: null,
    datesign: null,
    rule_params: null,
  };

  switch (payload.cycle) {
    case "week":
    case "month":
      if (payload.selectedDay == null || payload.selectedDay === "") {
        throw new Error("请选择日期");
      }
      updates.datesign = String(payload.selectedDay);
      break;

    case "once":
    case "year":
      if (!payload.expectDate) {
        throw new Error("请选择预计日期");
      }
      updates.finaldate = payload.expectDate;
      break;

    case "custom": {
      if (!payload.expectDate) {
        throw new Error("请选择起始日期");
      }
      if (!payload.customInterval || payload.customInterval <= 0) {
        throw new Error("请填写有效的间隔值");
      }
      if (!payload.customUnit) {
        throw new Error("请选择周期单位");
      }

      const offset = payload.customOffsetDays ?? 0;
      if (offset < 0) {
        throw new Error("延迟天数不能小于 0");
      }

      updates.finaldate = payload.expectDate;
      updates.datesign = null;
      updates.rule_params = JSON.stringify({
        interval: payload.customInterval,
        unit: payload.customUnit,
        offsetDays: offset,
      });
      break;
    }

    case "day":
      break;

    case "quarterMonthDay":
      if (
        payload.quarterMonthOfQuarter == null ||
        payload.quarterDayOfMonth == null
      ) {
        throw new Error("请填写季度内月份和日期");
      }
      updates.rule_params = JSON.stringify({
        monthOfQuarter: payload.quarterMonthOfQuarter,
        dayOfMonth: payload.quarterDayOfMonth,
      });
      break;

    case "quarterDay":
      if (
        payload.quarterDayOfQuarter == null ||
        payload.quarterDayOfQuarter <= 0
      ) {
        throw new Error("请填写季度第几天");
      }
      updates.rule_params = JSON.stringify({
        dayOfQuarter: payload.quarterDayOfQuarter,
      });
      break;

    case "monthAfterDay":
      if (
        payload.monthAfterAnchorDay == null ||
        payload.monthAfterOffsetDays == null ||
        payload.monthAfterOffsetDays < 0
      ) {
        throw new Error("请填写有效的每月规则");
      }
      updates.rule_params = JSON.stringify({
        anchorDay: payload.monthAfterAnchorDay,
        offsetDays: payload.monthAfterOffsetDays,
      });
      break;

    default:
      throw new Error(`不支持的周期类型: ${payload.cycle}`);
  }

  return db.asyncRun(
    `UPDATE schemes_project_info
     SET
       content = ?,
       round = ?,
       finaldate = ?,
       datesign = ?,
       rule_type = ?,
       rule_params = ?
     WHERE id = ?`,
    [
      updates.content,
      updates.round,
      updates.finaldate,
      updates.datesign,
      updates.rule_type,
      updates.rule_params,
      payload.id,
    ]
  );
}

export {
  getCategory,
  getselectoptions_s,
  getAccountType_s,
  getselects,
  addBill,
  addTransfer,
  getBillById,
  updateBill,
  updateTransfer,
  getAccountNames,
  deleteBill,
  gettotalpages,
  gettabledata_s,
  gettabledataForExport,
  getCategoryName_s,
  getAccountIDName,
  getSelect_s,
  getLastBill,
  UpdateAmount,
  UpdateAccountName,
  addAccount,
  getAccountCount,
  getAccountInfo_a,
  getFirstLevelConsumeAnalysis_m,
  totalBalance,
  addFirstCategory,
  addSpecificCategory,
  getselectoptions_m,
  timeStatistics,
  getFirstLevelIdAndName_m,
  getFirstLevel_A,
  getSpecific_A,
  getSpecificIdandName_A,
  updateDiary,
  addDiary,
  getLastDiaryId,
  getTableData_listDiary,
  getTotalPage_listDiary,
  addProject,
  getLastProjectID,
  getTableData_g,
  updateProject,
  getTotalPage_g,
  addSchedule,
  addYearSchedule,
  addDaySchedule,
  addMonthSchedule,
  addCustomSchedule,
  getLastSchedule,
  getTotalPage_schedule,
  updateSchedule_schedule,
  handleInfo_schedule,
  getTableData_schedule,
  getHandleInfo_schedule,
  changeDbPassword,
  importBillsFromExcel,
  getMostFrequentType,
  getMostFrequentAccount,
  getFirstLevel,
  getCategoryInfo,
  gettabledataWithBalance,
  gettabledataWithDoubleBalance,
  updateScheduleDetails,
}