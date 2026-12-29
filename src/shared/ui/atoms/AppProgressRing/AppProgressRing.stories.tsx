import type { Meta, StoryObj } from "@storybook/react";
import AppProgressRing from "./AppProgressRing";

const meta: Meta<typeof AppProgressRing> = {
  title: "shared/ui/atoms/AppProgressRing",
  component: AppProgressRing,
  tags: ["autodocs"],
  argTypes: {
    value: { control: "number", description: "한 만큼 (진한 색)" },
    total: { control: "number", description: "전체" },
    target: { control: "number", description: "지금까지 해 둘 만큼 (연한 색)" },
    className: { control: "text", description: "색과 크기" },
    children: { control: false, description: "가운데에 넣을 것" },
  },
};

export default meta;
type Story = StoryObj<typeof AppProgressRing>;

const source = (code: string) => ({ docs: { source: { code } } });

export const Default: Story = {
  args: { value: 6, total: 17, children: <strong className="text-text">6</strong> },
  parameters: source(`<AppProgressRing value={6} total={17}><strong className="text-text">6</strong></AppProgressRing>`),
};

export const WithTarget: Story = {
  args: { value: 6, total: 47, target: 17, children: <strong className="text-text">6</strong> },
  parameters: source(`<AppProgressRing value={6} total={47} target={17}><strong className="text-text">6</strong></AppProgressRing>`),
};

export const Done: Story = {
  args: { value: 4, total: 4, className: "text-purple-400", children: <strong className="text-text">4</strong> },
  parameters: source(`<AppProgressRing value={4} total={4} className="text-purple-400"><strong className="text-text">4</strong></AppProgressRing>`),
};
