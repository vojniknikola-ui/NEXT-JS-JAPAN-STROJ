import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

const variants = {
  primary: 'action-primary',
  secondary: 'action-outline',
  outline: 'action-outline',
  ghost: 'text-brand hover:bg-white/5',
  success: 'action-success',
  danger: 'action-danger',
};

const sizes = {
  sm: 'px-3',
  md: '',
  lg: 'min-h-[52px] px-6 text-base',
};

export default function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  return <button className={cn('action', variants[variant], sizes[size], className)} {...props} />;
}
