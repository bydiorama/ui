/**
 * Do the Paper components take the props the components take? (ADR 0034)
 *
 * `tsc` is the runner, as for every `*.types.test.tsx`. A designer sets these
 * props on an instance and an agent copies them into code, so a name or value
 * that exists on one side only is a screen that cannot be built as drawn.
 *
 * Each row compares one Paper source with the real props and names every
 * deliberate difference. Whatever is left over fails, and the error names it:
 * "Type '"inverse"' does not satisfy the constraint 'never'". A prop added to
 * a component therefore fails here until it is drawn or listed as omitted.
 *
 * Defaults are not types. `paper.browser.test.tsx` renders each component with
 * no optional props beside its Paper source with none.
 */
import type { AnchorHTMLAttributes, Attributes, ButtonHTMLAttributes, ComponentProps, FieldsetHTMLAttributes, HTMLAttributes, InputHTMLAttributes, SVGAttributes, TextareaHTMLAttributes } from "react";

import type { StatDeltaProps, StatFigureProps, StatTileProps } from "@/blocks/stat-tiles/stat-tiles.tsx";
import type { AccordionItemProps, AccordionProps, AccordionTriggerProps } from "@/ui/accordion/accordion.tsx";
import type { AvatarGroupProps, AvatarIntent, AvatarProps } from "@/ui/avatar/avatar.tsx";
import type { BadgeIntent, BadgeProps } from "@/ui/badge/badge.tsx";
import type { BannerActionProps, BannerProps } from "@/ui/banner/banner.tsx";
import type { ButtonProps, ButtonShape } from "@/ui/button/button.tsx";
import type { CalendarProps } from "@/ui/calendar/calendar.tsx";
import type { CardSortingItemProps } from "@/ui/card-sorting/card-sorting.tsx";
import type { ColorPickerProps } from "@/ui/color-picker/color-picker.tsx";
import type { ComboboxActionProps, ComboboxProps } from "@/ui/combobox/combobox.tsx";
import type { CardHeaderProps, CardProps } from "@/ui/card/card.tsx";
import type { ChatComposerProps } from "@/ui/chat-composer/chat-composer.tsx";
import type { ChatMessageReceiverProps, ChatMessageSenderProps } from "@/ui/chat-message/chat-message.tsx";
import type { ChatProgressActivity, ChatProgressChip, ChatProgressLane, ChatProgressNode, ChatProgressProps, ChatProgressStep } from "@/ui/chat-progress/chat-progress.tsx";
import type { ChatQuestionnaireOption, ChatQuestionnaireProps, ChatQuestionnaireTile } from "@/ui/chat-questionnaire/chat-questionnaire.tsx";
import type { ChatRun, ChatRunDockProps, ChatRunMarkProps } from "@/ui/chat-run-dock/chat-run-dock.tsx";
import type { ChatSource, ChatSourcesCitationProps, ChatSourcesProps } from "@/ui/chat-sources/chat-sources.tsx";
import type { ChatProposedTask, ChatTask, ChatTasksProps } from "@/ui/chat-tasks/chat-tasks.tsx";
import type { ChatWidgetActionsProps, ChatWidgetBodyProps, ChatWidgetHeaderProps, ChatWidgetMediaProps, ChatWidgetRailProps } from "@/ui/chat-widget/chat-widget.tsx";
import type { CheckboxProps } from "@/ui/checkbox/checkbox.tsx";
import type { DrawerContentProps } from "@/ui/drawer/drawer.tsx";
import type { DatePickerProps } from "@/ui/date-picker/date-picker.tsx";
import type { EmptyStateProps } from "@/ui/empty-state/empty-state.tsx";
import type { HeaderItemProps, HeaderProps } from "@/ui/header/header.tsx";
import type { ImageOverlayProps } from "@/ui/image-overlay/image-overlay.tsx";
import type { ImageUploadAddProps, ImageUploadFileProps, ImageUploadProps } from "@/ui/image-upload/image-upload.tsx";
import type { ImageEditProps } from "@/ui/image-edit/image-edit.tsx";
import type { InputProps } from "@/ui/input/input.tsx";
import type { MediaToggleProps } from "@/ui/media-toggle/media-toggle.tsx";
import type { MenuContentProps, MenuGroupProps, MenuItemProps, MenuSeparatorProps, MenuSubTriggerProps } from "@/ui/menu/menu.tsx";
import type { MeterIntent, MeterProps } from "@/ui/meter/meter.tsx";
import type { ModalContentProps } from "@/ui/modal/modal.tsx";
import type { NavRailItemProps, NavRailProps } from "@/ui/nav-rail/nav-rail.tsx";
import type { NumberFieldProps } from "@/ui/number-field/number-field.tsx";
import type { MultiselectProps } from "@/ui/multiselect/multiselect.tsx";
import type { SelectProps } from "@/ui/select/select.tsx";
import type { TextareaProps } from "@/ui/textarea/textarea.tsx";
import type { PopoverContentProps, PopoverListProps, PopoverRowProps } from "@/ui/popover/popover.tsx";
import type { ProgressProps, ProgressVariant } from "@/ui/progress/progress.tsx";
import type { RadioGroupProps, RadioProps } from "@/ui/radio/radio.tsx";
import type { RangeSliderProps } from "@/ui/range-slider/range-slider.tsx";
import type { SheetContentProps } from "@/ui/sheet/sheet.tsx";
import type { SidebarHeadingProps, SidebarItemProps, SidebarLayerProps, SidebarProfileProps, SidebarProps, SidebarSearchProps, SidebarSectionProps } from "@/ui/sidebar/sidebar.tsx";
import type { SiteHeaderItem, SiteHeaderProps } from "@/ui/site-header/site-header.tsx";
import type { SkeletonProps } from "@/ui/skeleton/skeleton.tsx";
import type { SliderProps } from "@/ui/slider/slider.tsx";
import type { SparklineProps } from "@/ui/sparkline/sparkline.tsx";
import type { StatusMatrixProps } from "@/ui/status-matrix/status-matrix.tsx";
import type { SwitchProps } from "@/ui/switch/switch.tsx";
import type { TableColumn, TableProps } from "@/ui/table/table.tsx";
import type { TabsListProps, TabsProps, TabsTabProps } from "@/ui/tabs/tabs.tsx";
import type { ThumbnailGroupProps, ThumbnailProps } from "@/ui/thumbnail/thumbnail.tsx";
import type { ToastIntent, ToastOptions } from "@/ui/toast/toast.tsx";
import type { TooltipContentProps } from "@/ui/tooltip/tooltip.tsx";

import type PaperAccordionItem from "../ui/accordion/accordion-item.paper.tsx";
import type PaperAccordion from "../ui/accordion/accordion.paper.tsx";
import type PaperAvatarGroup from "../ui/avatar/avatar-group.paper.tsx";
import type PaperAvatar from "../ui/avatar/avatar.paper.tsx";
import type PaperBadge from "../ui/badge/badge.paper.tsx";
import type PaperBannerAction from "../ui/banner/banner-action.paper.tsx";
import type PaperBanner from "../ui/banner/banner.paper.tsx";
import type PaperButton from "../ui/button/button.paper.tsx";
import type PaperCalendarDay from "../ui/calendar/calendar-day.paper.tsx";
import type PaperCalendarOption from "../ui/calendar/calendar-option.paper.tsx";
import type PaperCalendar from "../ui/calendar/calendar.paper.tsx";
import type PaperCardSortingItem from "../ui/card-sorting/card-sorting-item.paper.tsx";
import type PaperCardSorting from "../ui/card-sorting/card-sorting.paper.tsx";
import type PaperDatePicker from "../ui/date-picker/date-picker.paper.tsx";
import type PaperCard from "../ui/card/card.paper.tsx";
import type PaperCheckbox from "../ui/checkbox/checkbox.paper.tsx";
import type PaperDrawer from "../ui/drawer/drawer.paper.tsx";
import type PaperEmptyState from "../ui/empty-state/empty-state.paper.tsx";
import type PaperChromeControl from "../ui/header/chrome-control.paper.tsx";
import type PaperHeaderItem from "../ui/header/header-item.paper.tsx";
import type PaperHeader from "../ui/header/header.paper.tsx";
import type PaperImageOverlay from "../ui/image-overlay/image-overlay.paper.tsx";
import type PaperImageUploadAdd from "../ui/image-upload/image-upload-add.paper.tsx";
import type PaperImageUploadFile from "../ui/image-upload/image-upload-file.paper.tsx";
import type PaperImageUploadGrid from "../ui/image-upload/image-upload-grid.paper.tsx";
import type PaperImageUpload from "../ui/image-upload/image-upload.paper.tsx";
import type PaperMenuGroup from "../ui/menu/menu-group.paper.tsx";
import type PaperMenuItem from "../ui/menu/menu-item.paper.tsx";
import type PaperMenuSeparator from "../ui/menu/menu-separator.paper.tsx";
import type PaperMenuSubTrigger from "../ui/menu/menu-sub-trigger.paper.tsx";
import type PaperMenu from "../ui/menu/menu.paper.tsx";
import type PaperMeter from "../ui/meter/meter.paper.tsx";
import type PaperModal from "../ui/modal/modal.paper.tsx";
import type PaperNavRailItem from "../ui/nav-rail/nav-rail-item.paper.tsx";
import type PaperNavRail from "../ui/nav-rail/nav-rail.paper.tsx";
import type PaperPopoverList from "../ui/popover/popover-list.paper.tsx";
import type PaperPopoverRow from "../ui/popover/popover-row.paper.tsx";
import type PaperPopover from "../ui/popover/popover.paper.tsx";
import type PaperProgress from "../ui/progress/progress.paper.tsx";
import type PaperSheet from "../ui/sheet/sheet.paper.tsx";
import type PaperSidebarHeading from "../ui/sidebar/sidebar-heading.paper.tsx";
import type PaperSidebarItem from "../ui/sidebar/sidebar-item.paper.tsx";
import type PaperSidebarLayer from "../ui/sidebar/sidebar-layer.paper.tsx";
import type PaperSidebarProfile from "../ui/sidebar/sidebar-profile.paper.tsx";
import type PaperSidebarSearch from "../ui/sidebar/sidebar-search.paper.tsx";
import type PaperSidebarSection from "../ui/sidebar/sidebar-section.paper.tsx";
import type PaperSidebar from "../ui/sidebar/sidebar.paper.tsx";
import type PaperSiteHeaderMenuItem from "../ui/site-header/site-header-menu-item.paper.tsx";
import type PaperSiteHeaderMenu from "../ui/site-header/site-header-menu.paper.tsx";
import type PaperSiteHeader from "../ui/site-header/site-header.paper.tsx";
import type PaperSkeleton from "../ui/skeleton/skeleton.paper.tsx";
import type PaperSwitch from "../ui/switch/switch.paper.tsx";
import type PaperMultiselectOption from "../ui/multiselect/multiselect-option.paper.tsx";
import type PaperMultiselect from "../ui/multiselect/multiselect.paper.tsx";
import type PaperColorPickerArea from "../ui/color-picker/color-picker-area.paper.tsx";
import type PaperColorPickerSwatch from "../ui/color-picker/color-picker-swatch.paper.tsx";
import type PaperColorPickerTrack from "../ui/color-picker/color-picker-track.paper.tsx";
import type PaperColorPicker from "../ui/color-picker/color-picker.paper.tsx";
import type PaperComboboxAction from "../ui/combobox/combobox-action.paper.tsx";
import type PaperComboboxGroup from "../ui/combobox/combobox-group.paper.tsx";
import type PaperComboboxOption from "../ui/combobox/combobox-option.paper.tsx";
import type PaperCombobox from "../ui/combobox/combobox.paper.tsx";
import type PaperInput from "../ui/input/input.paper.tsx";
import type PaperNumberField from "../ui/number-field/number-field.paper.tsx";
import type PaperSelectOption from "../ui/select/select-option.paper.tsx";
import type PaperSelect from "../ui/select/select.paper.tsx";
import type PaperTextarea from "../ui/textarea/textarea.paper.tsx";
import type PaperImageEdit from "../ui/image-edit/image-edit.paper.tsx";
import type PaperMediaToggle from "../ui/media-toggle/media-toggle.paper.tsx";
import type PaperRadioGroup from "../ui/radio/radio-group.paper.tsx";
import type PaperRadio from "../ui/radio/radio.paper.tsx";
import type PaperRangeSlider from "../ui/range-slider/range-slider.paper.tsx";
import type PaperSlider from "../ui/slider/slider.paper.tsx";
import type PaperTabsList from "../ui/tabs/tabs-list.paper.tsx";
import type PaperTab from "../ui/tabs/tabs-tab.paper.tsx";
import type PaperThumbnailGroup from "../ui/thumbnail/thumbnail-group.paper.tsx";
import type PaperThumbnail from "../ui/thumbnail/thumbnail.paper.tsx";
import type PaperStatDelta from "../blocks/stat-tiles/stat-delta.paper.tsx";
import type PaperStatFigure from "../blocks/stat-tiles/stat-figure.paper.tsx";
import type PaperStatTile from "../blocks/stat-tiles/stat-tile.paper.tsx";
import type PaperStatTiles from "../blocks/stat-tiles/stat-tiles.paper.tsx";
import type PaperChatComposer from "../ui/chat-composer/chat-composer.paper.tsx";
import type PaperChatMessageReceiver from "../ui/chat-message/chat-message-receiver.paper.tsx";
import type PaperChatMessageSender from "../ui/chat-message/chat-message-sender.paper.tsx";
import type PaperChatProgressActivity from "../ui/chat-progress/chat-progress-activity.paper.tsx";
import type PaperChatProgressBranch from "../ui/chat-progress/chat-progress-branch.paper.tsx";
import type PaperChatProgressChip from "../ui/chat-progress/chat-progress-chip.paper.tsx";
import type PaperChatProgressLane from "../ui/chat-progress/chat-progress-lane.paper.tsx";
import type PaperChatProgressStep from "../ui/chat-progress/chat-progress-step.paper.tsx";
import type PaperChatProgress from "../ui/chat-progress/chat-progress.paper.tsx";
import type PaperChatQuestionnaireOption from "../ui/chat-questionnaire/chat-questionnaire-option.paper.tsx";
import type PaperChatQuestionnaireTile from "../ui/chat-questionnaire/chat-questionnaire-tile.paper.tsx";
import type PaperChatQuestionnaire from "../ui/chat-questionnaire/chat-questionnaire.paper.tsx";
import type PaperChatRunDockRun from "../ui/chat-run-dock/chat-run-dock-run.paper.tsx";
import type PaperChatRunDock from "../ui/chat-run-dock/chat-run-dock.paper.tsx";
import type PaperChatRunMark from "../ui/chat-run-dock/chat-run-mark.paper.tsx";
import type PaperChatSourcesCard from "../ui/chat-sources/chat-sources-card.paper.tsx";
import type PaperChatSourcesCitation from "../ui/chat-sources/chat-sources-citation.paper.tsx";
import type PaperChatSourcesPreview from "../ui/chat-sources/chat-sources-preview.paper.tsx";
import type PaperChatSourcesRow from "../ui/chat-sources/chat-sources-row.paper.tsx";
import type PaperChatSources from "../ui/chat-sources/chat-sources.paper.tsx";
import type PaperChatTasksProposedTask from "../ui/chat-tasks/chat-tasks-proposed-task.paper.tsx";
import type PaperChatTasksTask from "../ui/chat-tasks/chat-tasks-task.paper.tsx";
import type PaperChatTasks from "../ui/chat-tasks/chat-tasks.paper.tsx";
import type PaperChatWidgetActions from "../ui/chat-widget/chat-widget-actions.paper.tsx";
import type PaperChatWidgetBody from "../ui/chat-widget/chat-widget-body.paper.tsx";
import type PaperChatWidgetCaption from "../ui/chat-widget/chat-widget-caption.paper.tsx";
import type PaperChatWidgetHeader from "../ui/chat-widget/chat-widget-header.paper.tsx";
import type PaperChatWidgetMedia from "../ui/chat-widget/chat-widget-media.paper.tsx";
import type PaperChatWidgetRail from "../ui/chat-widget/chat-widget-rail.paper.tsx";
import type PaperChatWidget from "../ui/chat-widget/chat-widget.paper.tsx";
import type PaperSparkline from "../ui/sparkline/sparkline.paper.tsx";
import type PaperStatusMatrix from "../ui/status-matrix/status-matrix.paper.tsx";
import type PaperTableCell from "../ui/table/table-cell.paper.tsx";
import type PaperTableHeaderCell from "../ui/table/table-header-cell.paper.tsx";
import type PaperTableHeaderRow from "../ui/table/table-header-row.paper.tsx";
import type PaperTableRow from "../ui/table/table-row.paper.tsx";
import type PaperTable from "../ui/table/table.paper.tsx";
import type PaperToast from "../ui/toast/toast.paper.tsx";
import type PaperTooltip from "../ui/tooltip/tooltip.paper.tsx";

/** The only two props every Paper component may add: states and schemes are the browser's in code. */
type PaperOnly = "state" | "scheme";

type KeyOf<T> = T extends unknown ? keyof T : never;
type ValueOf<T, K> = T extends unknown ? (K extends keyof T ? NonNullable<T[K]> : never) : never;
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

interface Differences {
  /** Real props Paper does not draw. */
  omitted?: string;
  /** Props drawn with another type, because Paper's panel cannot edit the real one. */
  retyped?: string;
  /** Values the component reads from its parent, which a Paper component cannot. */
  fromParent?: string;
  /** Content that code passes to a part, or reads off one, and a Paper component takes itself. */
  fromPart?: string;
}
type Listed<D, K extends keyof Differences> = K extends unknown ? (D extends Record<K, infer Names> ? Names : never) : never;

/** The real props that are the component's own: not the element's, and not the part name every component owns. */
type Own<Real, Native> = Exclude<KeyOf<Real>, keyof Native | "children" | "data-slot">;

/** Every undeclared difference, and every declared one that is no longer true. `never` when the two agree. */
type Undeclared<Real, Native, Paper, D extends Differences | object> =
  | Exclude<Own<Real, Native>, keyof Paper | Listed<D, "omitted">>
  | Exclude<keyof Paper, Own<Real, Native> | PaperOnly | "children" | Listed<D, "fromParent" | "fromPart">>
  | Extract<keyof Paper, Listed<D, "omitted">>
  | Exclude<Listed<D, "omitted" | "retyped">, Own<Real, Native>>
  | {
      [K in Exclude<keyof Paper & Own<Real, Native>, Listed<D, "retyped">>]: Equal<
        NonNullable<Paper[K]>,
        ValueOf<Real, K>
      > extends true
        ? never
        : [prop: K, onlyInPaper: Exclude<NonNullable<Paper[K]>, ValueOf<Real, K>>, onlyInCode: Exclude<ValueOf<Real, K>, NonNullable<Paper[K]>>];
    }[Exclude<keyof Paper & Own<Real, Native>, Listed<D, "retyped">>];

type Nothing<T extends never> = T;

/** An optional enum: Paper needs a value for leaving it out, and `none` is that value. */
type WithNone<Paper, Real extends string> = Equal<NonNullable<Paper>, Real | "none"> extends true ? never : [Paper, Real];

export type Checks = [
  Nothing<
    Undeclared<
      ButtonProps,
      ButtonHTMLAttributes<HTMLButtonElement>,
      ComponentProps<typeof PaperButton>,
      { omitted: "render" | "staticTap"; retyped: "shape" }
    >
  >,
  // Omitting `shape` follows the brand, and Paper needs a value for that.
  Nothing<Exclude<ComponentProps<typeof PaperButton>["shape"], ButtonShape | "brand" | undefined>>,
  Nothing<Exclude<ButtonShape, ComponentProps<typeof PaperButton>["shape"]>>,

  Nothing<
    Undeclared<
      CheckboxProps,
      InputHTMLAttributes<HTMLInputElement>,
      ComponentProps<typeof PaperCheckbox>,
      { omitted: "defaultIsChecked" | "onCheckedChange"; retyped: "description" }
    >
  >,

  Nothing<
    Undeclared<
      TabsTabProps & Pick<TabsProps, "variant" | "orientation">,
      HTMLAttributes<HTMLButtonElement>,
      ComponentProps<typeof PaperTab>,
      { omitted: "value"; retyped: "count"; fromParent: "isSelected" }
    >
  >,
  Nothing<
    Undeclared<
      TabsListProps & Pick<TabsProps, "variant" | "orientation">,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperTabsList>,
      object
    >
  >,

  Nothing<
    Undeclared<RadioProps, InputHTMLAttributes<HTMLInputElement>, ComponentProps<typeof PaperRadio>, { fromParent: "isSelected" | "isInvalid" }>
  >,
  // Disabled and invalid are on each option. The gap follows the options' descriptions, which Paper cannot see.
  Nothing<
    Undeclared<
      RadioGroupProps,
      FieldsetHTMLAttributes<HTMLFieldSetElement>,
      ComponentProps<typeof PaperRadioGroup>,
      { omitted: "value" | "onValueChange" | "isDisabled" | "isInvalid"; fromPart: "hasDescriptions" }
    >
  >,

  // A number that may be left out, a function and a pair have no control in Paper's panel, so they are text.
  Nothing<
    Undeclared<
      SliderProps,
      object,
      ComponentProps<typeof PaperSlider>,
      { omitted: "defaultValue" | "onValueChange" | "step" | "getAriaValueText" | "decrementLabel" | "incrementLabel" | "className"; retyped: "origin" | "formatValue" }
    >
  >,
  Nothing<
    Undeclared<
      RangeSliderProps,
      object,
      ComponentProps<typeof PaperRangeSlider>,
      { omitted: "defaultValue" | "onValueChange" | "step" | "minStepsBetweenValues" | "startThumbLabel" | "endThumbLabel" | "className"; retyped: "value" | "formatValue" }
    >
  >,
  Nothing<
    Undeclared<
      MediaToggleProps,
      ButtonHTMLAttributes<HTMLButtonElement>,
      ComponentProps<typeof PaperMediaToggle>,
      { omitted: "target" | "defaultIsPaused" | "onPausedChange" | "pauseLabel" | "playLabel" }
    >
  >,
  Nothing<
    Undeclared<
      ImageEditProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperImageEdit>,
      {
        omitted:
          | "alt" | "defaultZoom" | "onZoomChange" | "defaultRotation" | "onRotationChange" | "cropLabel"
          | "zoomOutLabel" | "zoomInLabel" | "rotateLeftLabel" | "rotateRightLabel" | "keyboardHint";
      }
    >
  >,

  // `variant` is Badge's deprecated alias, and `status` Avatar's and Meter's (#96).
  Nothing<Undeclared<BadgeProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperBadge>, { omitted: "variant"; retyped: "intent" }>>,
  Nothing<WithNone<ComponentProps<typeof PaperBadge>["intent"], BadgeIntent>>,

  Nothing<
    Undeclared<AvatarProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperAvatar>, { omitted: "status" | "statusLabel"; retyped: "intent" }>
  >,
  Nothing<WithNone<ComponentProps<typeof PaperAvatar>["intent"], AvatarIntent>>,
  Nothing<Undeclared<AvatarGroupProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperAvatarGroup>, { omitted: "overflowLabel" }>>,

  Nothing<
    Undeclared<
      SwitchProps,
      InputHTMLAttributes<HTMLInputElement>,
      ComponentProps<typeof PaperSwitch>,
      { omitted: "defaultIsChecked" | "onCheckedChange"; retyped: "description" }
    >
  >,

  // Paper holds no gradient token, so a drawn gradient would ignore the file's brand.
  Nothing<Undeclared<ProgressProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperProgress>, { retyped: "variant" }>>,
  Nothing<Equal<NonNullable<ComponentProps<typeof PaperProgress>["variant"]>, Exclude<ProgressVariant, "gradient">> extends true ? never : "variant">,

  Nothing<Undeclared<MeterProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperMeter>, { omitted: "status"; retyped: "intent" }>>,
  Nothing<WithNone<ComponentProps<typeof PaperMeter>["intent"], MeterIntent>>,

  Nothing<Undeclared<SkeletonProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperSkeleton>, object>>,

  // The remove control is drawn by `state`, since code shows it on hover and focus only.
  Nothing<
    Undeclared<ThumbnailProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperThumbnail>, { omitted: "alt" | "onRemove" | "removeLabel" }>
  >,
  Nothing<Undeclared<ThumbnailGroupProps, HTMLAttributes<HTMLSpanElement>, ComponentProps<typeof PaperThumbnailGroup>, { omitted: "overflowLabel" }>>,

  // `variant` is the deprecated alias of `intent` (#96). A filled `dismissLabel` is what shows the close button.
  Nothing<
    Undeclared<BannerProps, Omit<HTMLAttributes<HTMLDivElement>, "title">, ComponentProps<typeof PaperBanner>, { omitted: "variant" | "isLive" | "onDismiss"; retyped: "title" }>
  >,
  Nothing<
    Undeclared<
      BannerActionProps,
      ButtonHTMLAttributes<HTMLButtonElement> & Attributes,
      ComponentProps<typeof PaperBannerAction>,
      { omitted: "render" | "staticTap" | "shape" | "isBusy" | "isDisabled"; fromParent: "intent" }
    >
  >,

  Nothing<Undeclared<EmptyStateProps, Omit<HTMLAttributes<HTMLDivElement>, "title">, ComponentProps<typeof PaperEmptyState>, object>>,

  // Where a panel opens is the browser's; a designer places the instance.
  Nothing<
    Undeclared<TooltipContentProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperTooltip>, { omitted: "side" | "align" | "sideOffset" | "alignOffset" | "container" }>
  >,
  Nothing<
    Undeclared<MenuContentProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperMenu>, { omitted: "side" | "align" | "sideOffset" | "alignOffset" | "container" }>
  >,
  Nothing<Undeclared<MenuItemProps, object, ComponentProps<typeof PaperMenuItem>, { omitted: "onSelect" | "render" | "className" }>>,
  Nothing<Undeclared<MenuSubTriggerProps, object, ComponentProps<typeof PaperMenuSubTrigger>, { omitted: "className" }>>,
  Nothing<Undeclared<MenuGroupProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperMenuGroup>, object>>,
  // No props on either side.
  Nothing<Own<MenuSeparatorProps, HTMLAttributes<HTMLDivElement>> | Exclude<keyof ComponentProps<typeof PaperMenuSeparator>, "key">>,

  // One toast's options. `type` is the deprecated alias of `intent` (#96), and an action is its label.
  Nothing<
    Undeclared<
      ToastOptions,
      object,
      ComponentProps<typeof PaperToast>,
      { omitted: "id" | "type" | "timeout" | "priority" | "onClose" | "onRemove"; retyped: "title" | "description" | "intent" | "action" }
    >
  >,
  Nothing<WithNone<ComponentProps<typeof PaperToast>["intent"], ToastIntent>>,

  Nothing<
    Undeclared<
      AccordionItemProps & AccordionTriggerProps & Pick<AccordionProps, "variant">,
      object,
      ComponentProps<typeof PaperAccordionItem>,
      { omitted: "value" | "className"; fromParent: "isOpen"; fromPart: "title" }
    >
  >,
  // Its settings reach the items through context, so in Paper they are on each item.
  Nothing<
    Undeclared<
      AccordionProps,
      object,
      ComponentProps<typeof PaperAccordion>,
      { omitted: "variant" | "headingLevel" | "value" | "defaultValue" | "onValueChange" | "isMultiple" | "isDisabled" | "className" }
    >
  >,
  Nothing<
    Undeclared<
      CardProps & Pick<CardHeaderProps, "subtitle" | "actions">,
      HTMLAttributes<HTMLElement>,
      ComponentProps<typeof PaperCard>,
      { omitted: "onOpenChange"; retyped: "subtitle" | "actions" | "collapsible"; fromPart: "title" | "footer" }
    >
  >,
  Nothing<
    Undeclared<
      ModalContentProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperModal>,
      { omitted: "container" | "initialFocus" | "finalFocus"; fromPart: "title" | "description" | "footer" }
    >
  >,
  // Two Paper components, because the two variants take different parts.
  Nothing<
    Undeclared<
      PopoverContentProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperPopover>,
      { omitted: "variant" | "side" | "align" | "sideOffset" | "alignOffset" | "container"; fromPart: "title" | "description" }
    >
  >,
  Nothing<
    Undeclared<
      PopoverContentProps & PopoverListProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperPopoverList>,
      { omitted: "variant" | "side" | "align" | "sideOffset" | "alignOffset" | "container" | "maxRows"; fromPart: "placeholder" | "value" | "footer" }
    >
  >,
  Nothing<Undeclared<PopoverRowProps, HTMLAttributes<HTMLElement>, ComponentProps<typeof PaperPopoverRow>, { omitted: "render" }>>,

  Nothing<
    Undeclared<
      DrawerContentProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperDrawer>,
      { omitted: "label" | "handleLabel" | "container" | "snapPoints" | "snapPoint" | "defaultSnapPoint" | "onSnapPointChange" | "initialFocus" | "finalFocus"; fromPart: "title" | "header" | "footer" }
    >
  >,
  Nothing<
    Undeclared<
      SheetContentProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperSheet>,
      { omitted: "label" | "container" | "initialFocus" | "finalFocus"; fromPart: "title" | "header" | "footer" | "content" }
    >
  >,
  // Code has a class recipe for a <button>, so the button's own attribute is its only prop.
  Nothing<Undeclared<Pick<ButtonHTMLAttributes<HTMLButtonElement>, "disabled">, object, ComponentProps<typeof PaperChromeControl>, object>>,
  // `affix` is true or an object in code, and Paper's panel has one list for both.
  Nothing<Undeclared<HeaderProps, HTMLAttributes<HTMLElement>, ComponentProps<typeof PaperHeader>, { retyped: "affix"; fromPart: "start" | "end" }>>,
  Nothing<Undeclared<HeaderItemProps, AnchorHTMLAttributes<HTMLElement>, ComponentProps<typeof PaperHeaderItem>, { omitted: "render"; fromParent: "isOverMedia" }>>,

  Nothing<Undeclared<SidebarProps, HTMLAttributes<HTMLElement>, ComponentProps<typeof PaperSidebar>, { omitted: "layer" | "defaultLayer" | "onLayerChange" }>>,
  Nothing<Undeclared<SidebarSectionProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperSidebarSection>, { omitted: "defaultIsOpen" | "onOpenChange" }>>,
  Nothing<Undeclared<SidebarItemProps, HTMLAttributes<HTMLElement>, ComponentProps<typeof PaperSidebarItem>, { omitted: "href" | "render"; fromParent: "isInSection" }>>,
  Nothing<Undeclared<SidebarHeadingProps, HTMLAttributes<HTMLParagraphElement>, ComponentProps<typeof PaperSidebarHeading>, object>>,
  // An input's own attributes, which are what a designer fills in here.
  Nothing<
    Undeclared<SidebarSearchProps & Pick<InputHTMLAttributes<HTMLInputElement>, "value" | "placeholder">, Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "placeholder" | "size">, ComponentProps<typeof PaperSidebarSearch>, { omitted: "label" | "ref"; retyped: "value" }>
  >,
  Nothing<Undeclared<SidebarProfileProps, HTMLAttributes<HTMLButtonElement>, ComponentProps<typeof PaperSidebarProfile>, { omitted: "layer" }>>,
  Nothing<Undeclared<SidebarLayerProps, Omit<HTMLAttributes<HTMLDivElement>, "title">, ComponentProps<typeof PaperSidebarLayer>, { omitted: "backLabel" }>>,

  // The rail shows no names at all.
  Nothing<Undeclared<NavRailProps, HTMLAttributes<HTMLElement>, ComponentProps<typeof PaperNavRail>, { omitted: "label" }>>,
  Nothing<Undeclared<NavRailItemProps, HTMLAttributes<HTMLElement>, ComponentProps<typeof PaperNavRailItem>, { omitted: "label" | "href" | "render" }>>,

  // Code takes data and draws the parts. Paper takes the parts, and the open menu is a second component.
  Nothing<
    Undeclared<
      SiteHeaderProps,
      HTMLAttributes<HTMLElement>,
      ComponentProps<typeof PaperSiteHeader>,
      { omitted: "collapseBelow" | "navLabel" | "menuLabel" | "closeText" | "closeLabel" | "menuFooter"; retyped: "brand" | "items" | "cta" | "affix"; fromParent: "isCollapsed"; fromPart: "wordmark" }
    >
  >,
  Nothing<
    Undeclared<
      SiteHeaderProps,
      HTMLAttributes<HTMLElement>,
      ComponentProps<typeof PaperSiteHeaderMenu>,
      { omitted: "collapseBelow" | "isOverMedia" | "scrim" | "affix" | "navLabel" | "menuText" | "menuLabel" | "closeLabel"; retyped: "brand" | "items" | "cta" | "menuFooter"; fromPart: "wordmark" }
    >
  >,
  Nothing<Undeclared<SiteHeaderItem, object, ComponentProps<typeof PaperSiteHeaderMenuItem>, { omitted: "href" }>>,

  // Dates are text in Paper's panel, and the days that cannot be chosen are a list.
  Nothing<
    Undeclared<
      CalendarProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperCalendar>,
      { omitted: "label" | "onValueChange" | "defaultMonth" | "onMonthChange"; retyped: "value" | "month" | "today" | "isDateDisabled" }
    >
  >,
  // Code draws these two from the props above, so every prop comes from the calendar.
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperCalendarDay>, { fromParent: "children" | "isSelected" | "isToday" | "isDisabled" }>>,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperCalendarOption>, { fromParent: "children" | "isSelected" | "isCurrent" }>>,
  Nothing<Undeclared<ImageOverlayProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperImageOverlay>, { omitted: "alt"; fromPart: "title" | "description" }>>,

  Nothing<
    Undeclared<CardSortingItemProps, HTMLAttributes<HTMLLIElement>, ComponentProps<typeof PaperCardSortingItem>, { fromPart: "trailing" }>
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperCardSorting>, object>>,

  // Options and choices are text in Paper's panel, with commas between.
  Nothing<
    Undeclared<
      MultiselectProps,
      object,
      ComponentProps<typeof PaperMultiselect>,
      { omitted: "defaultValue" | "onValueChange" | "emptyMessage" | "className"; retyped: "items" | "value" }
    >
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperMultiselectOption>, { fromParent: "isSelected" | "isDisabled" }>>,

  Nothing<
    Undeclared<
      DatePickerProps,
      object,
      ComponentProps<typeof PaperDatePicker>,
      {
        omitted: "defaultValue" | "onValueChange" | "defaultIsOpen" | "onOpenChange" | "formatValue" | "defaultMonth" | "onMonthChange" | "container" | "className";
        retyped: "value" | "month" | "today" | "isDateDisabled";
      }
    >
  >,

  Nothing<
    Undeclared<
      ImageUploadProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperImageUpload>,
      { omitted: "accept" | "isMultiple"; retyped: "preview" | "actions" }
    >
  >,
  Nothing<Undeclared<ImageUploadFileProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperImageUploadFile>, { omitted: "onCancel"; retyped: "icon" }>>,
  Nothing<Undeclared<ImageUploadAddProps, HTMLAttributes<HTMLButtonElement>, ComponentProps<typeof PaperImageUploadAdd>, { omitted: "label" }>>,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperImageUploadGrid>, object>>,

  // A field's value and placeholder are the element's own, and Paper draws them.
  Nothing<
    Undeclared<
      InputProps,
      Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "placeholder" | "size">,
      ComponentProps<typeof PaperInput>,
      { omitted: "onValueChange"; retyped: "value" | "shape"; fromPart: "hasEndButton" }
    >
  >,
  Nothing<
    Undeclared<
      TextareaProps,
      Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "placeholder" | "rows">,
      ComponentProps<typeof PaperTextarea>,
      { omitted: "onValueChange" | "isResizable"; retyped: "value" }
    >
  >,
  // The value is drawn as the text the field shows, and the bounds as text that may be empty.
  Nothing<
    Undeclared<
      NumberFieldProps,
      Pick<InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "form" | "autoFocus" | "onFocus" | "onBlur" | "aria-describedby">,
      ComponentProps<typeof PaperNumberField>,
      {
        omitted: "decrementLabel" | "incrementLabel" | "defaultValue" | "onValueChange" | "step" | "largeStep" | "formatOptions" | "locale" | "className";
        retyped: "value" | "min" | "max";
      }
    >
  >,
  Nothing<
    Undeclared<SelectProps, object, ComponentProps<typeof PaperSelect>, { omitted: "defaultValue" | "onValueChange" | "container" | "className"; retyped: "items" }>
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperSelectOption>, { fromParent: "description" | "isSelected" | "isDisabled" }>>,

  // The options are layers in Paper, so the list and what searches it stay in code.
  Nothing<
    Undeclared<
      ComboboxProps,
      object,
      ComponentProps<typeof PaperCombobox>,
      {
        omitted:
          | "items"
          | "value"
          | "defaultValue"
          | "onValueChange"
          | "defaultInputValue"
          | "onInputValueChange"
          | "onSubmitAction"
          | "onSubmitText"
          | "filter"
          | "onRetryAction"
          | "onRetry"
          | "resultsMessage"
          | "triggerLabel"
          | "clearLabel"
          | "linkRender"
          | "container"
          | "className";
        retyped: "emptyMessage";
      }
    >
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperComboboxOption>, { fromParent: "isSelected" | "isDisabled" | "isLink" }>>,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperComboboxGroup>, { fromParent: "label" }>>,
  Nothing<Undeclared<ComboboxActionProps, object, ComponentProps<typeof PaperComboboxAction>, { omitted: "onAction" }>>,

  Nothing<
    Undeclared<
      ColorPickerProps,
      object,
      ComponentProps<typeof PaperColorPicker>,
      { omitted: "defaultValue" | "onValueChange" | "defaultIsOpen" | "onOpenChange" | "container" | "className"; retyped: "swatches" }
    >
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperColorPickerArea>, { fromParent: "value" }>>,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperColorPickerTrack>, { fromParent: "value" | "kind" }>>,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperColorPickerSwatch>, { fromParent: "value" | "isSelected" }>>,

  // Status and data.
  Nothing<Undeclared<StatusMatrixProps, Omit<SVGAttributes<SVGSVGElement>, "max">, ComponentProps<typeof PaperStatusMatrix>, { omitted: "isHeld" | "label" }>>,
  // Code takes numbers. Paper edits them as text, with commas between.
  Nothing<
    Undeclared<
      SparklineProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperSparkline>,
      { omitted: "label" | "description"; retyped: "data" | "domain" }
    >
  >,
  // Code formats the change, and its sign is the direction.
  Nothing<
    Undeclared<
      StatDeltaProps,
      object,
      ComponentProps<typeof PaperStatDelta>,
      { omitted: "unit" | "format" | "pointsSuffix" | "pointsLabel" | "locale" | "upLabel" | "downLabel"; retyped: "change"; fromPart: "direction" }
    >
  >,
  // The row decides a tile's share and its lines, from how many there are.
  Nothing<
    Undeclared<
      StatTileProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperStatTile>,
      { omitted: "ref"; retyped: "delta" | "trend"; fromParent: "share" | "hasStartLine" | "hasTopLine" | "isTrendUnder" }
    >
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperStatTiles>, object>>,
  Nothing<Undeclared<StatFigureProps, object, ComponentProps<typeof PaperStatFigure>, { retyped: "delta" }>>,
  // The rows and columns are layers in Paper, so what reads the data stays in code.
  Nothing<
    Undeclared<
      TableProps<unknown>,
      object,
      ComponentProps<typeof PaperTable>,
      { omitted: "caption" | "columns" | "getRowId" | "rowDetails" | "size" | "sort" | "defaultSort" | "onSortChange" | "isRowDisabled" | "isLoading" | "loadingRowCount" | "layout" | "minWidth" | "isSelectable" | "getRowLabel" | "selectAllLabel" | "selectedIds" | "defaultSelectedIds" | "onSelectionChange" | "className" | "ref"; retyped: "rows" | "empty"; fromPart: "head" }
    >
  >,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperTableHeaderRow>, { fromParent: "size" | "isSelectable" | "selection" | "cells" }>>,
  Nothing<
    Undeclared<
      TableColumn<unknown>,
      object,
      ComponentProps<typeof PaperTableHeaderCell>,
      { omitted: "key" | "isNumeric" | "isPrimary" | "cell"; fromParent: "sort" | "isFirst" | "size" }
    >
  >,
  Nothing<
    Undeclared<
      object,
      object,
      ComponentProps<typeof PaperTableRow>,
      { fromParent: "size" | "isSelectable" | "isSelected" | "isDisabled" | "isLoading" | "isFirst" | "isLast" | "cells" | "details" }
    >
  >,
  Nothing<
    Undeclared<
      TableColumn<unknown>,
      object,
      ComponentProps<typeof PaperTableCell>,
      { omitted: "key" | "header" | "isHeaderHidden" | "isSortable" | "cell"; fromParent: "isDisabled" | "isLoading" | "loadingLength" | "isFirst" | "size"; fromPart: "content" }
    >
  >,

  // The chat thread.
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperChatWidget>, object>>,
  Nothing<Undeclared<ChatWidgetHeaderProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperChatWidgetHeader>, object>>,
  Nothing<Undeclared<ChatWidgetBodyProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperChatWidgetBody>, { omitted: "scrollLabel" }>>,
  // The picture is a layer in code.
  Nothing<Undeclared<ChatWidgetMediaProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperChatWidgetMedia>, { retyped: "overlay"; fromPart: "src" }>>,
  Nothing<Undeclared<ChatWidgetRailProps, HTMLAttributes<HTMLUListElement>, ComponentProps<typeof PaperChatWidgetRail>, { omitted: "label" }>>,
  Nothing<Undeclared<object, object, ComponentProps<typeof PaperChatWidgetCaption>, object>>,
  Nothing<Undeclared<ChatWidgetActionsProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperChatWidgetActions>, { retyped: "end" }>>,
  // The value decides which answers are chosen.
  Nothing<
    Undeclared<
      ChatQuestionnaireProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatQuestionnaire>,
      { omitted: "value" | "onValueChange" | "onSubmitAction" | "onSkipAction"; retyped: "options" }
    >
  >,
  Nothing<Undeclared<ChatQuestionnaireOption, object, ComponentProps<typeof PaperChatQuestionnaireOption>, { omitted: "id"; fromParent: "isSelected" | "isMuted" }>>,
  Nothing<
    Undeclared<
      ChatQuestionnaireTile,
      object,
      ComponentProps<typeof PaperChatQuestionnaireTile>,
      { omitted: "id" | "alt" | "isHandoff"; fromParent: "isSelected" }
    >
  >,
  Nothing<
    Undeclared<
      ChatMessageSenderProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatMessageSender>,
      { omitted: "onRetryAction"; retyped: "attachments" }
    >
  >,
  Nothing<
    Undeclared<
      ChatMessageReceiverProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatMessageReceiver>,
      { omitted: "onRetryAction"; retyped: "actions" | "meta" }
    >
  >,
  // Code stacks the field when the text needs a second line.
  Nothing<
    Undeclared<
      ChatComposerProps,
      Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "placeholder">,
      ComponentProps<typeof PaperChatComposer>,
      { omitted: "label" | "onValueChange" | "onSubmitAction" | "onStopAction" | "sendLabel" | "stopLabel" | "maxRows"; retyped: "value" | "layout" | "endActions" | "attachments" }
    >
  >,
  // The parts of these are arrays of objects in code, and layers in Paper.
  Nothing<
    Undeclared<
      ChatRunDockProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatRunDock>,
      { omitted: "isHeld" | "onStopAction" | "stopLabel"; retyped: "runs" }
    >
  >,
  Nothing<Undeclared<ChatRun, object, ComponentProps<typeof PaperChatRunDockRun>, { omitted: "id"; retyped: "value"; fromParent: "hasStop" }>>,
  Nothing<Undeclared<ChatRunMarkProps, HTMLAttributes<HTMLDivElement>, ComponentProps<typeof PaperChatRunMark>, { omitted: "onAction" | "onRetryAction" }>>,
  Nothing<
    Undeclared<
      ChatTasksProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatTasks>,
      { omitted: "statusLabels" | "onRunAction" | "onChangeAction" | "onDropAction" | "getDropLabel" | "defaultIsOpen" | "onOpenChange"; retyped: "tasks"; fromPart: "currentLabel" }
    >
  >,
  Nothing<Undeclared<ChatTask, object, ComponentProps<typeof PaperChatTasksTask>, { omitted: "id" | "onRetryAction" }>>,
  Nothing<Undeclared<ChatProposedTask, object, ComponentProps<typeof PaperChatTasksProposedTask>, { omitted: "id"; fromParent: "number" | "isDroppable" }>>,
  Nothing<
    Undeclared<
      ChatProgressProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatProgress>,
      { omitted: "isHeld" | "expandLabel" | "onRetryAction" | "onStopAction" | "defaultIsOpen" | "onOpenChange"; retyped: "steps" | "lanes" | "activities" | "reasoning"; fromPart: "hasFailure" }
    >
  >,
  Nothing<
    Undeclared<
      ChatProgressStep,
      object,
      ComponentProps<typeof PaperChatProgressStep>,
      { omitted: "id" | "onRetryAction"; retyped: "chips" | "steps"; fromParent: "isLast" }
    >
  >,
  Nothing<
    Undeclared<
      ChatProgressNode,
      object,
      ComponentProps<typeof PaperChatProgressBranch>,
      { omitted: "id" | "onRetryAction"; retyped: "chips"; fromParent: "isLast" | "isLastStep" }
    >
  >,
  Nothing<
    Undeclared<
      ChatProgressLane,
      object,
      ComponentProps<typeof PaperChatProgressLane>,
      { omitted: "id" | "onRetryAction"; retyped: "steps"; fromParent: "isLast"; fromPart: "hasSteps" | "isOpen" }
    >
  >,
  Nothing<Undeclared<ChatProgressChip, object, ComponentProps<typeof PaperChatProgressChip>, object>>,
  Nothing<Undeclared<ChatProgressActivity, object, ComponentProps<typeof PaperChatProgressActivity>, object>>,
  Nothing<
    Undeclared<
      ChatSourcesProps,
      HTMLAttributes<HTMLDivElement>,
      ComponentProps<typeof PaperChatSources>,
      { omitted: "isHeld" | "defaultIsOpen" | "onOpenChange" | "cardCount"; retyped: "moreLabel"; fromParent: "kinds" | "sources" | "cards" }
    >
  >,
  Nothing<
    Undeclared<
      ChatSource,
      object,
      ComponentProps<typeof PaperChatSourcesRow>,
      { omitted: "id" | "excerpt" | "href" | "actionLabel" | "render"; fromParent: "number" | "isCited"; fromPart: "isLinked" }
    >
  >,
  Nothing<
    Undeclared<
      ChatSource,
      object,
      ComponentProps<typeof PaperChatSourcesCard>,
      { omitted: "id" | "excerpt" | "href" | "isExternal" | "actionLabel" | "render"; fromParent: "number" | "isCited"; fromPart: "isLinked" }
    >
  >,
  Nothing<
    Undeclared<
      ChatSource,
      object,
      ComponentProps<typeof PaperChatSourcesPreview>,
      { omitted: "id" | "href" | "render"; fromParent: "number" | "page" | "count"; fromPart: "isLinked" }
    >
  >,
  Nothing<
    Undeclared<
      ChatSourcesCitationProps,
      ButtonHTMLAttributes<HTMLButtonElement>,
      ComponentProps<typeof PaperChatSourcesCitation>,
      { omitted: "sourceIds"; fromParent: "isStreaming" }
    >
  >,
];
