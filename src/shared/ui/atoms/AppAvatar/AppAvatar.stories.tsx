import type { Meta, StoryObj } from "@storybook/react";
import { AppAvatar } from ".";

const meta: Meta<typeof AppAvatar> = {
  title: "shared/ui/atoms/AppAvatar",
  component: AppAvatar,
  tags: ["autodocs"],
  argTypes: {
    src: { control: "text", description: "이미지 주소. 없거나 깨지면 이름의 머리글자" },
    name: { control: "text", description: "스크린리더 이름 겸 머리글자 재료" },
    size: { control: "select", options: ["xs", "sm", "md", "lg"], description: "xs 24 · sm 32 · md 40 · lg 56px" },
  },
  args: { name: "김개발" },
};

export default meta;
type Story = StoryObj<typeof AppAvatar>;

export const Default: Story = {
  parameters: { docs: { source: { code: `<AppAvatar name="김개발" />` } } },
};

/** 이름도 사진도 없으면 사람 아이콘 */
export const Empty: Story = {
  args: { name: undefined },
  parameters: { docs: { source: { code: `<AppAvatar />` } } },
};
