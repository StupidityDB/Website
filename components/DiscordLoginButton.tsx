import { FaDiscord } from 'react-icons/fa'
import { DISCORD_LOGIN_URL } from '@global/functions/constants'
import type { JSX } from 'react'

interface DiscordLoginButtonProps {
  label?: string
  className?: string
  iconSize?: number
}

export default function DiscordLoginButton({
  label = 'Login with Discord',
  className = '',
  iconSize = 16,
}: DiscordLoginButtonProps): JSX.Element {
  return (
    <a href={DISCORD_LOGIN_URL} className={`button ${className}`}>
      <FaDiscord size={iconSize} aria-hidden />
      <span>{label}</span>
    </a>
  )
}
