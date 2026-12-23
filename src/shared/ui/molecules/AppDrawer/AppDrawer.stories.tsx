import type { Meta, StoryObj } from "@storybook/react";
import { AppDrawer } from ".";

const meta: Meta<typeof AppDrawer> = {
  title: "shared/ui/molecules/AppDrawer",
  component: AppDrawer,
  tags: ["autodocs"],
  argTypes: {
    side: { control: "select", options: ["right", "left"], description: "열리는 쪽" },
    size: { control: "select", options: ["sm", "md", "lg"], description: "sm 360 · md 480 · lg 640px. 좁은 화면은 꽉 찬다" },
  },
  args: { open: true, onClose: () => {}, title: "메뉴", size: "sm", children: "내용" },
};

export default meta;
type Story = StoryObj<typeof AppDrawer>;

export const Default: Story = {
  parameters: {
    docs: { source: { code: `<AppDrawer open={open} onClose={close} title="메뉴" size="sm">내용</AppDrawer>` } },
  },
};
