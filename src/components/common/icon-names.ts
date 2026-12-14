import { iconRegistry } from './icon-registry'

/** All registered semantic icon names — for admin pickers. */
export const ICON_NAMES = Object.keys(iconRegistry) as Array<keyof typeof iconRegistry>
