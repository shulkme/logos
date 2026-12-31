import type { ComponentPropsWithoutRef, ReactNode, ReactElement } from 'react'
export type LogoDefaults = {
  size?: number | string
  mono?: boolean
  color?: string
}
export type LogoProps = Omit<
  ComponentPropsWithoutRef<'svg'>,
  'children' | 'dangerouslySetInnerHTML' | 'color'
> &
  LogoDefaults
export type LogoProviderProps = LogoDefaults & { children?: ReactNode }
export declare function LogoProvider(props: LogoProviderProps): ReactElement
