import type { Meta, StoryObj } from "@storybook/react";
import AppChart from "./AppChart";
import { getBarOption } from "./barOption";

const months = [
  { name: "10월", value: 12, isStrong: false },
  { name: "11월", value: 18, isStrong: false },
  { name: "12월", value: 33 },
];

const meta: Meta<typeof AppChart> = {
  title: "shared/ui/molecules/AppChart",
  component: AppChart,
  tags: ["autodocs"],
  argTypes: {
    label: { control: "text", description: "스크린리더가 읽는 차트 이름" },
    height: { control: "number", description: "높이 (px)" },
  },
};

export default meta;
type Story = StoryObj<typeof AppChart>;

export const Bar: Story = {
  args: {
    label: "월별 푼 문제 수",
    height: 180,
    getOption: (theme) => getBarOption(theme, months, { unit: "문제" }),
    rows: months.map(({ name, value }) => [name, `${value}문제`]),
  },
  parameters: {
    docs: { source: { code: `<AppChart label="월별 푼 문제 수" height={180} getOption={(theme) => getBarOption(theme, months, { unit: "문제" })} rows={rows} />` } },
  },
};

export const HorizontalBar: Story = {
  args: {
    label: "유형별 오답 수",
    height: 120,
    getOption: (theme) => getBarOption(theme, months, { unit: "개", isHorizontal: true }),
    rows: months.map(({ name, value }) => [name, `${value}개`]),
  },
  parameters: { docs: { source: { code: `getBarOption(theme, items, { unit: "개", isHorizontal: true })` } } },
};
