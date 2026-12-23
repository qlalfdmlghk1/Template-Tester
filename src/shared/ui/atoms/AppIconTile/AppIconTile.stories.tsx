import type { Meta, StoryObj } from "@storybook/react";
import AppIconTile from "./AppIconTile";

const meta: Meta<typeof AppIconTile> = {
  title: "shared/ui/atoms/AppIconTile",
  component: AppIconTile,
  tags: ["autodocs"],
  argTypes: {
    name: { control: "text", description: "heroicons 이름" },
    tone: { control: "select", options: ["brand", "danger"], description: "색" },
  },
};

export default meta;
type Story = StoryObj<typeof AppIconTile>;

export const Brand: Story = {
  args: { name: "document-text" },
  parameters: { docs: { source: { code: `<AppIconTile name="document-text" />` } } },
};

export const Danger: Story = {
  args: { name: "exclamation-triangle", tone: "danger" },
  parameters: { docs: { source: { code: `<AppIconTile name="exclamation-triangle" tone="danger" />` } } },
};
