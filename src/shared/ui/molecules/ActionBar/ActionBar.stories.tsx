import type { Meta, StoryObj } from "@storybook/react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import ActionBar from "./ActionBar";

const meta: Meta<typeof ActionBar> = {
  title: "shared/ui/molecules/ActionBar",
  component: ActionBar,
  tags: ["autodocs"],
  argTypes: { hasDivider: { control: "boolean", description: "위에 선을 그어 내용과 나눈다" }, children: { control: false } },
};

export default meta;
type Story = StoryObj<typeof ActionBar>;

export const Single: Story = {
  args: { children: <AppButton>확인 완료</AppButton> },
  parameters: { docs: { source: { code: `<ActionBar><AppButton>확인 완료</AppButton></ActionBar>` } } },
};

export const Two: Story = {
  args: {
    hasDivider: true,
    children: (
      <>
        <AppButton variant="outline">취소</AppButton>
        <AppButton>저장</AppButton>
      </>
    ),
  },
  parameters: {
    docs: { source: { code: `<ActionBar hasDivider>\n  <AppButton variant="outline">취소</AppButton>\n  <AppButton>저장</AppButton>\n</ActionBar>` } },
  },
};
