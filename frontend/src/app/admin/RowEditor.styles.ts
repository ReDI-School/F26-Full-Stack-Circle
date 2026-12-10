import { tv } from 'tailwind-variants';

export const rowEditorStyles = tv({
  base: 'relative flex flex-col gap-4 overflow-visible rounded-[24px] border border-border bg-surface p-6',
});

export const rowHeaderStyles = tv({
  base: 'flex flex-wrap items-baseline gap-3',
});

export const rowTitleStyles = tv({
  base: 'font-display text-xl font-black text-ink',
});

export const slotCounterStyles = tv({
  base: 'text-xs text-muted',
});

export const productsContainerStyles = tv({
  base: 'flex flex-wrap gap-2',
});

export const productChipStyles = tv({
  base: 'flex max-w-full items-center gap-2 rounded-pill border border-border bg-bg py-1 pl-1.5 pr-2',
});

export const productImageStyles = tv({
  base: 'shrink-0 overflow-hidden rounded-full bg-[repeating-linear-gradient(45deg,#e1f0f3_0px,#e1f0f3_10px,#edf6f7_10px,#edf6f7_20px)]',
  variants: {
    size: {
      chip: 'size-[30px]',
      dropdown: 'size-[34px] rounded-lg',
    },
    variant: {
      blue: 'bg-primary-100',
    },
  },
  defaultVariants: {
    size: 'chip',
    variant: 'blue',
  },
});

export const productPlaceholderStyles = tv({
  base: 'flex size-full items-center justify-center rounded-[inherit]',
  variants: {
    variant: {
      blue: 'bg-[repeating-linear-gradient(45deg,#e1f0f3_0px,#e1f0f3_10px,#edf6f7_10px,#edf6f7_20px)]',
      peach:
        'bg-[repeating-linear-gradient(45deg,#fce5dc_0px,#fce5dc_10px,#fff0ea_10px,#fff0ea_20px)]',
      grey: 'bg-[repeating-linear-gradient(45deg,#e2e9eb_0px,#e2e9eb_10px,#edf1f2_10px,#edf1f2_20px)]',
    },
  },
  defaultVariants: {
    variant: 'blue',
  },
});

export const productTitleStyles = tv({
  base: 'max-w-[180px] truncate text-caption font-bold text-ink',
});

export const productPriceStyles = tv({
  base: 'shrink-0 text-body font-black text-secondary',
});

export const removeProductButtonStyles = tv({
  base: [
    'grid place-items-center',
    'w-[22px] h-[22px]',
    'rounded-full',
    'bg-surface text-muted',
    'text-[12px] font-bold',
    'cursor-pointer',
    'border border-border',
    'hover:bg-secondary-100',
    'hover:text-danger-text',
    'disabled:cursor-not-allowed',
  ],
});

export const removeProductIconStyles = tv({
  base: 'text-[12px] font-black leading-none',
});

export const emptyStateStyles = tv({
  base: 'text-sm text-muted',
});

export const searchContainerStyles = tv({
  base: 'relative w-full max-w-[320px]',
});

export const searchInputWrapperStyles = tv({
  base: '[&>div>label]:sr-only',
});

export const fullRowMessageStyles = tv({
  base: 'rounded-input border border-border bg-bg px-4 py-3 text-sm text-muted',
});

export const searchDropdownStyles = tv({
  base: 'absolute left-0 top-full z-30 mt-1 max-h-[280px] w-[380px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[16px] border border-border bg-surface p-2 shadow-menu',
});

export const searchMessageStyles = tv({
  base: 'px-3 py-4 text-sm text-muted',
});

export const searchResultStyles = tv({
  base: 'flex w-full items-center gap-3 rounded-input px-2 py-2 text-left transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50',
});

export const searchResultDetailsStyles = tv({
  base: 'min-w-0 flex-1',
});

export const searchResultTitleStyles = tv({
  base: 'block truncate text-caption font-bold text-ink',
});

export const searchResultCategoryStyles = tv({
  base: 'block truncate text-xs text-muted',
});

export const addProductTextStyles = tv({
  base: 'shrink-0 text-xs font-bold text-primary',
});

export const productSearchStyles = tv({
  base: 'relative w-full max-w-[320px]',
});

export const productSearchInputStyles = tv({
  base: '[&>div>label]:sr-only',
});

export const productSearchDropdownStyles = tv({
  base: 'absolute left-0 top-full z-30 mt-1 max-h-[280px] w-[380px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[16px] border border-border bg-surface p-2 shadow-menu',
});

export const productSearchResultStyles = tv({
  base: 'flex w-full items-center gap-3 rounded-input px-2 py-2 text-left transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-50',
});

export const productSearchDetailsStyles = tv({
  base: 'min-w-0 flex-1',
});

export const productSearchTitleStyles = tv({
  base: 'block truncate text-caption font-bold text-ink',
});

export const productSearchCategoryStyles = tv({
  base: 'block truncate text-xs text-muted',
});

export const productSearchPriceStyles = tv({
  base: 'shrink-0 text-caption font-black text-secondary',
});

export const productSearchAddStyles = tv({
  base: 'shrink-0 text-xs font-bold text-primary-700',
});

export const productSearchMessageStyles = tv({
  base: 'px-3 py-4 text-sm text-muted',
});

export const productSearchDisabledStyles = tv({
  base: 'rounded-input border border-border bg-bg px-4 py-3 text-sm text-muted',
});
