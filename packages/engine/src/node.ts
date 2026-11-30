// packages/engine/src/node.ts — серверная точка входа.
// fs-адаптер живёт отдельно, чтобы не ломать браузерную сборку.
export { FileSystemStorage } from './config/storage/node/FileSystemStorage';
