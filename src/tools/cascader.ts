import { getCategory, getSelect_s, getselects } from "./dbTools";

interface CategoryCascaderOptions {
  // 限定一级分类的收支方向（consume / income）。不传时返回全部一级分类。
  flow?: string | null;
  // 允许覆盖默认的 cascader props
  overrides?: Record<string, any>;
}

// 懒加载根层级时按方向取一级分类，避免「options 为空 → lazyLoad(undefined) →
// 查库拿到空数组 → 下拉一直显示暂无数据」的问题。
async function loadRootCategories(flow?: string | null) {
  if (flow) {
    return (await getselects(flow)) || [];
  }
  return (await getSelect_s()) || [];
}

// 分类级联选择器的公共 props。
// Element Plus 在 options 为空且 lazy 时会主动调用 lazyLoad(undefined) 初始化根层级，
// 此时 node.data 是空对象、node.data.id 为 undefined，不能再拿去查二级分类。
// 这里统一处理根层级、空节点和查询失败。
export function createCategoryCascaderProps(
  options: CategoryCascaderOptions = {}
) {
  const { flow = null, overrides = {} } = options;

  return {
    expandTrigger: "hover",
    label: "name",
    value: "id",
    children: "children",
    lazy: true,
    lazyLoad(node: any, resolve: (data: any[]) => void, reject?: () => void) {
      const isRoot =
        !node || node.root || !node.data || node.data.id === undefined;

      if (isRoot) {
        // 根层级失败时 resolve 空数组：调用 reject 会把 initialLoaded 复位，
        // 容易和「options 为空」互相触发形成重试循环
        loadRootCategories(flow)
          .then((rows: any[]) => resolve(rows || []))
          .catch(() => resolve([]));
        return;
      }

      // 二级节点失败时调用 reject：node.loaded 保持 false，重新展开即可再次加载。
      // 若只是 resolve([])，节点会被标记为已加载，之后永远拿不到数据。
      getCategory(node.data.id)
        .then((rows: any[]) => resolve(rows || []))
        .catch(() => (reject ? reject() : resolve([])));
    },
    ...overrides,
  };
}
