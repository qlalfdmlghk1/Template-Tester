import type { Meta, StoryObj } from "@storybook/react";
import { AppIconButton } from ".";

const closeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true">
    <path d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const meta: Meta<typeof AppIconButton> = {
  title: "shared/ui/atoms/AppIconButton",
  component: AppIconButton,
  tags: ["autodocs"],
  argTypes: {
    variant: { control: "select", options: ["ghost", "secondary", "primary", "danger"], description: "버튼 모양" },
    size: { control: "select", options: ["sm", "md", "lg"], description: "sm 32 · md 40 · lg 48px" },
    label: { control: "text", description: "스크린리더 이름 겸 툴팁 문구" },
  },
  args: { icon: closeIcon, label: "닫기" },
};

export default meta;
type Story = StoryObj<typeof AppIconButton>;

export const Default: Story = {
  parameters: { docs: { source: { code: `<AppIconButton icon={<CloseIcon />} label="닫기" />` } } },
};

export const Disabled: Story = {
  args: { disabled: true },
  parameters: { docs: { source: { code: `<AppIconButton icon={<CloseIcon />} label="닫기" disabled />` } } },
};
