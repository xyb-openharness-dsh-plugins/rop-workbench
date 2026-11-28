/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（早产儿视网膜病 · 小早瞳宝 RopPal · 罕见病 R3 #71）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（rop-main）。
 * `API_PREFIX` 必须为包名 slug（rop-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'rop-main'
export const PACKAGE_NAME = '@xyb-community/rop-workbench'
export const API_PREFIX = 'rop'
export const HOME_DIR = 'rop'
export const DB_FILE = 'rop_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7871
