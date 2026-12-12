// every unknown address  →  the same terminal in 404 mode (see src/lib/terminal.ts)
import { terminalPage } from '../lib/terminal';
export const GET = () => terminalPage('404');
