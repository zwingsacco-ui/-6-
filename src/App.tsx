/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  BookOpen, 
  Map, 
  Table, 
  Gamepad2, 
  Lightbulb, 
  AlertTriangle, 
  ChevronRight, 
  CheckCircle2, 
  XCircle,
  RefreshCcw,
  Info,
  BookMarked,
  BrainCircuit,
  History,
  Clock,
  Loader2
} from 'lucide-react';

// --- AI Initialization ---
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// --- Types ---
type Difficulty = '基础' | '提高' | '挑战';

interface Question {
  id: number;
  type: 'choice' | 'fill';
  difficulty: Difficulty;
  category: string;
  content: string;
  options?: string[];
  answer: string;
  analysis: string;
}

interface WrongRecord {
  id: string;
  question: Question;
  userAnswer: string;
  timestamp: number;
}

// --- Data ---

const MIND_MAP_DATA = [
  {
    category: "数与运算",
    icon: <BookOpen className="w-5 h-5" />,
    color: "bg-blue-500",
    nodes: [
      { title: "分数乘法", desc: "基础：分数加减法", logic: "后续学习比和百分数的基础" },
      { title: "分数除法", desc: "核心：倒数的认识", logic: "分数乘法的逆运算" },
      { title: "比", desc: "关联：除法与分数", logic: "解决按比例分配问题" },
      { title: "百分数（一）", desc: "应用：生活中的比", logic: "分数的特殊形式" }
    ]
  },
  {
    category: "图形与几何",
    icon: <Map className="w-5 h-5" />,
    color: "bg-green-500",
    nodes: [
      { title: "位置与方向（二）", desc: "基础：数对", logic: "利用方向和距离确定位置" },
      { title: "圆", desc: "核心：周长与面积", logic: "认识曲线图形的特征" }
    ]
  },
  {
    category: "统计与概率",
    icon: <Table className="w-5 h-5" />,
    color: "bg-purple-500",
    nodes: [
      { title: "扇形统计图", desc: "关联：百分数", logic: "表示部分与总量的关系" }
    ]
  },
  {
    category: "数学思维",
    icon: <Lightbulb className="w-5 h-5" />,
    color: "bg-amber-500",
    nodes: [
      { title: "数与形", desc: "思想：数形结合", logic: "利用几何直观解决代数问题" }
    ]
  }
];

const CONCEPTS = [
  { name: "分数乘整数", desc: "用分子乘整数的积作分子，分母不变", example: "2/9 × 3 = 2/3" },
  { name: "倒数", desc: "乘积是1的两个数互为倒数", example: "3/4 的倒数是 4/3" },
  { name: "分数除法", desc: "除以一个不为0的数，等于乘这个数的倒数", example: "4/5 ÷ 2 = 2/5" },
  { name: "比的基本性质", desc: "比的前项和后项同时乘或除以相同的数(0除外)，比值不变", example: "6:8 = 3:4" },
  { name: "圆的周长", desc: "C = πd 或 C = 2πr", example: "r=3cm, C ≈ 18.84cm" },
  { name: "圆的面积", desc: "S = πr²", example: "r=2cm, S ≈ 12.56cm²" },
  { name: "百分数", desc: "表示一个数是另一个数的百分之多少", example: "14% 表示 14/100" }
];

const LIFE_SCENARIOS = [
  { title: "烘焙大师", category: "分数乘法", content: "做1个蛋糕要 1/2 杯糖，做3个就要 1/2 × 3 = 1.5 杯。", usage: "按比例调整配方。" },
  { title: "小小导航员", category: "位置与方向", content: "告诉外卖小哥：我在校门北偏东 30° 方向 200 米处。", usage: "精准描述方位。" },
  { title: "井盖为什么是圆的？", category: "圆", content: "圆的直径处处相等，怎么放都不会掉进井里。", usage: "理解图形特征的应用。" },
  { title: "商场大减价", category: "百分数", content: "原价 100 元，打八折就是 80%，现价 80 元。", usage: "购物时快速计算优惠。" },
  { title: "压岁钱管家", category: "统计图", content: "用扇形图看：买书占 30%，存钱占 50%，零食占 20%。", usage: "直观理财。" },
  { title: "油漆刷墙", category: "分数乘法", content: "一面墙 20m²，刷了 1/3，刷了多少？20 × 1/3 ≈ 6.67m²。", usage: "估算工程进度。" },
  { title: "蜂鸟飞行", category: "分数乘法", content: "蜂鸟速度 3/10 km/分，2/3 分钟飞多少？3/10 × 2/3 = 1/5 km。", usage: "计算极速运动距离。" },
  { title: "故宫建筑", category: "分数乘法", content: "故宫 72 万 m²，建筑占 5/24，建筑面积多少？72 × 5/24 = 15 万 m²。", usage: "分析空间占比。" },
  { title: "空气质量", category: "分数乘法", content: "全年 365 天，优良天数占 288/365，优良天数是 288 天。", usage: "统计环境数据。" },
  { title: "身体水分", category: "分数除法", content: "儿童水分占体重 4/5，水分 28kg，体重多少？28 ÷ 4/5 = 35kg。", usage: "了解生理健康指标。" },
  { title: "爸爸的体重", category: "分数除法", content: "我 35kg，比爸爸轻 8/15，爸爸多重？35 ÷ (1 - 8/15) = 75kg。", usage: "进行家庭成员数据对比。" },
  { title: "城市距离", category: "位置与方向", content: "沈阳在北京北偏东方向，海口在南偏西方向。", usage: "建立宏观地理位置感。" },
  { title: "齿轮转动", category: "比", content: "大齿轮 140 齿，小齿轮是它的 1/5，小齿轮有 28 齿。", usage: "理解机械传动原理。" },
  { title: "道路合修", category: "分数除法", content: "甲修 12 天，乙修 18 天，合修 1 ÷ (1/12 + 1/18) = 7.2 天。", usage: "规划多人协作效率。" },
  { title: "黄金分割", category: "比", content: "五角星中短边与长边比约 0.618:1，这是最美的比例。", usage: "发现艺术与自然之美。" },
  { title: "草坪喷灌", category: "圆", content: "射程 10m，喷灌面积 S = 3.14 × 10² = 314m²。", usage: "计算农业灌溉覆盖范围。" },
  { title: "运动场跑道", category: "圆", content: "直道 85.96m，弯道是半圆，计算一圈长度确定起跑线。", usage: "公平组织体育竞赛。" },
  { title: "蒙古包底面", category: "圆", content: "蒙古包底面做成圆形，在周长相等时面积最大。", usage: "利用几何原理优化建筑。" },
  { title: "恩格尔系数", category: "百分数", content: "食品支出占总支出比，反映家庭生活水平。", usage: "量化经济生活质量。" },
  { title: "投篮命中率", category: "百分数", content: "5 投 3 中，命中率 3 ÷ 5 = 60%。", usage: "评估体育竞技表现。" }
];

const PITFALLS = [
  { title: "忘了翻跟头", wrong: "1/2 ÷ 1/4 = 1/8", right: "1/2 × 4 = 2", tip: "除号变乘号，除数变倒数。" },
  { title: "半径直径混淆", wrong: "r=3，面积=3.14×6", right: "3.14×3²=28.26", tip: "面积是半径平方乘π。" },
  { title: "比的后项为0", wrong: "5 : 0", right: "后项不能为0", tip: "比的后项相当于除数。" },
  { title: "单位不统一", wrong: "1m : 20cm = 1:20", right: "100cm : 20cm = 5:1", tip: "计算比或面积前先对齐单位。" },
  { title: "π取值错误", wrong: "π = 3", right: "π ≈ 3.14", tip: "考试通常取3.14，除非特别说明。" },
  { title: "百分号漏写", wrong: "命中率是 60", right: "命中率是 60%", tip: "百分数必须带上 % 符号。" },
  { title: "多百分之几忘了减1", wrong: "14÷12=116.7%", right: "116.7% - 100% = 16.7%", tip: "求增加率要减去基准 1。" },
  { title: "倒数误以为是负数", wrong: "2 的倒数是 -2", right: "2 的倒数是 1/2", tip: "倒数是乘积为1，不是相反数。" },
  { title: "约分错位", wrong: "分子与分子约分", right: "分子与分母约分", tip: "只能交叉或上下约分。" },
  { title: "扇形图总和", wrong: "各部分和为 90%", right: "总和必须是 100%", tip: "检查数据是否完整。" },
  { title: "方向写反", wrong: "东偏南 30° 写成 南偏东 30°", right: "看清起始边", tip: "偏向哪边，哪边就是起始。" },
  { title: "面积单位换算", wrong: "1 m² = 100 cm²", right: "1 m² = 10000 cm²", tip: "进率是长度进率的平方。" },
  { title: "0的倒数", wrong: "0 的倒数是 0", right: "0 没有倒数", tip: "0 不能做分母。" },
  { title: "单位“1”变化", wrong: "连续两次降价10%等于降20%", right: "1×0.9×0.9=0.81", tip: "第二次的单位1是降价后的值。" },
  { title: "比和比值", wrong: "比值写成 3:4", right: "比值是一个数(3/4)", tip: "比是关系，比值是结果。" },
  { title: "周长面积公式记混", wrong: "C = πr²", right: "C = 2πr, S = πr²", tip: "周长是一次方，面积是二次方。" },
  { title: "半圆周长", wrong: "半圆周长 = πr", right: "半圆周长 = πr + 2r", tip: "别忘了那条直径边！" },
  { title: "增加几分之几", wrong: "增加 1/4 就是原来的 1/4", right: "是原来的 (1 + 1/4)", tip: "注意“增加”和“是”的区别。" },
  { title: "百分率上限", wrong: "出勤率 120%", right: "最高 100%", tip: "部分不能超过总量。" },
  { title: "比例分配总份数", wrong: "3:2 分配，一份是 1/3", right: "一份是 1/(3+2) = 1/5", tip: "先求总份数再分配。" }
];

const QUESTION_BANK: Question[] = [
  { id: 1, type: 'choice', difficulty: '基础', category: '分数乘法', content: '3/4 的倒数是？', options: ['4/3', '1', '3/4', '1/4'], answer: '4/3', analysis: '乘积为1的两个数互为倒数。3/4 × 4/3 = 1。' },
  { id: 2, type: 'fill', difficulty: '基础', category: '圆', content: '一个圆的半径是 2cm，它的周长是 ___ cm。(π取3.14)', answer: '12.56', analysis: '圆的周长公式 C = 2πr = 2 × 3.14 × 2 = 12.56cm。' },
  { id: 3, type: 'choice', difficulty: '提高', category: '比', content: '5:8 的比值是？', options: ['1.6', '0.625', '5', '8'], answer: '0.625', analysis: '比值 = 前项 ÷ 后项 = 5 ÷ 8 = 0.625。' },
  { id: 4, type: 'fill', difficulty: '提高', category: '百分数', content: '80 的 15% 是 ___。', answer: '12', analysis: '求一个数的百分之几是多少，用乘法：80 × 15% = 80 × 0.15 = 12。' },
  { id: 5, type: 'choice', difficulty: '挑战', category: '圆', content: '一个圆的半径扩大到原来的 3 倍，它的面积扩大到原来的几倍？', options: ['3', '6', '9', '27'], answer: '9', analysis: '面积 S = πr²。半径变为 3r，面积变为 π(3r)² = 9πr²，即扩大 9 倍。' },
  { id: 6, type: 'fill', difficulty: '基础', category: '分数乘法', content: '1/2 × 1/3 = ___', answer: '1/6', analysis: '分数乘分数，分子相乘作分子，分母相乘作分母。' },
  { id: 7, type: 'choice', difficulty: '提高', category: '百分数', content: '下列哪个百分数可能超过 100%？', options: ['出勤率', '成活率', '增长率', '合格率'], answer: '增长率', analysis: '出勤、成活、合格率最高都是 100%，增长率可以无限大。' },
  { id: 8, type: 'fill', difficulty: '挑战', category: '比', content: '一个长方形的长与宽的比是 3:2，周长是 20cm，面积是 ___ cm²。', answer: '24', analysis: '长+宽 = 20÷2 = 10cm。长 = 10 × 3/5 = 6cm，宽 = 10 × 2/5 = 4cm。面积 = 6 × 4 = 24cm²。' },
  { id: 9, type: 'choice', difficulty: '基础', category: '统计图', content: '在扇形统计图中，所有扇形百分比的和是？', options: ['50%', '100%', '360%', '不确定'], answer: '100%', analysis: '扇形统计图表示部分与总量的关系，总量为 1，即 100%。' },
  { id: 10, type: 'fill', difficulty: '提高', category: '分数除法', content: '12 ÷ 3/4 = ___', answer: '16', analysis: '12 ÷ 3/4 = 12 × 4/3 = 4 × 4 = 16。' }
];

// --- Components ---

const SectionTitle = ({ children, icon, color }: { children: React.ReactNode, icon: React.ReactNode, color: string }) => (
  <div className="flex items-center gap-3 mb-6">
    <div className={`p-2 rounded-lg text-white ${color}`}>
      {icon}
    </div>
    <h2 className="text-2xl font-bold tracking-tight">{children}</h2>
  </div>
);

const MindMap = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
    {MIND_MAP_DATA.map((item, idx) => (
      <motion.div 
        key={idx}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: idx * 0.1 }}
        className="glass p-6 rounded-2xl card-hover"
      >
        <div className="flex items-center gap-2 mb-4">
          <div className={`p-1.5 rounded-md text-white ${item.color}`}>
            {item.icon}
          </div>
          <h3 className="font-bold text-lg">{item.category}</h3>
        </div>
        <div className="space-y-4">
          {item.nodes.map((node, nIdx) => (
            <div key={nIdx} className="relative pl-4 border-l-2 border-slate-200">
              <div className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-white border-2 border-slate-300" />
              <h4 className="font-semibold text-slate-800">{node.title}</h4>
              <p className="text-sm text-slate-500 mb-1">{node.desc}</p>
              <div className="flex items-center gap-1 text-xs text-blue-600 font-medium">
                <ChevronRight className="w-3 h-3" />
                <span>{node.logic}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    ))}
  </div>
);

const ConceptTable = () => (
  <div className="glass rounded-2xl overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-100 border-bottom border-slate-200">
            <th className="p-4 font-bold text-slate-700">核心概念/公式</th>
            <th className="p-4 font-bold text-slate-700">一句话解释</th>
            <th className="p-4 font-bold text-slate-700">数字例子</th>
          </tr>
        </thead>
        <tbody>
          {CONCEPTS.map((c, i) => (
            <tr key={i} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
              <td className="p-4 font-semibold text-blue-700">{c.name}</td>
              <td className="p-4 text-slate-600">{c.desc}</td>
              <td className="p-4 font-mono text-sm bg-slate-50/50">{c.example}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const QuizApp = ({ onWrongAnswer }: { onWrongAnswer: (record: WrongRecord) => void }) => {
  const [started, setStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => [...QUESTION_BANK].sort(() => Math.random() - 0.5).slice(0, 10), [started]);

  const handleStart = () => {
    setStarted(true);
    setCurrentIdx(0);
    setScore(0);
    setAnswers([]);
    setShowAnalysis(false);
    setFinished(false);
  };

  const currentQ = questions[currentIdx];

  const handleSubmit = (ans: string) => {
    if (showAnalysis) return;
    
    const isCorrect = ans.trim() === currentQ.answer;
    if (isCorrect) {
      setScore(s => s + 1);
    } else {
      onWrongAnswer({
        id: Math.random().toString(36).substr(2, 9),
        question: currentQ,
        userAnswer: ans,
        timestamp: Date.now()
      });
    }
    
    setAnswers([...answers, ans]);
    setShowAnalysis(true);
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setShowAnalysis(false);
      setUserAnswer('');
    } else {
      setFinished(true);
    }
  };

  if (!started) {
    return (
      <div className="glass p-12 rounded-3xl text-center">
        <Gamepad2 className="w-16 h-16 text-blue-500 mx-auto mb-6" />
        <h3 className="text-2xl font-bold mb-4">六年级数学互动练习</h3>
        <p className="text-slate-500 mb-8 max-w-md mx-auto">
          包含选择题与填空题，难度分三级。每次随机抽取 10 道题，答完即看解析。
        </p>
        <button 
          onClick={handleStart}
          className="bg-blue-600 text-white px-8 py-3 rounded-full font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
        >
          开始挑战
        </button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="glass p-12 rounded-3xl text-center">
        <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-6" />
        <h3 className="text-3xl font-bold mb-2">挑战结束！</h3>
        <p className="text-5xl font-black text-blue-600 mb-4">{score * 10} <span className="text-xl font-normal text-slate-400">分</span></p>
        <p className="text-slate-500 mb-8">你答对了 {score} / 10 道题。</p>
        <button 
          onClick={() => setStarted(false)}
          className="flex items-center gap-2 bg-slate-800 text-white px-8 py-3 rounded-full font-bold mx-auto hover:bg-slate-900 transition-all"
        >
          <RefreshCcw className="w-4 h-4" />
          重新开始
        </button>
      </div>
    );
  }

  return (
    <div className="glass p-8 rounded-3xl min-h-[400px] flex flex-col">
      <div className="flex justify-between items-center mb-8">
        <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Question {currentIdx + 1} / 10</span>
        <div className="flex gap-2">
          <span className={`px-2 py-1 rounded text-xs font-bold ${
            currentQ.difficulty === '基础' ? 'bg-green-100 text-green-700' :
            currentQ.difficulty === '提高' ? 'bg-blue-100 text-blue-700' :
            'bg-red-100 text-red-700'
          }`}>
            {currentQ.difficulty}
          </span>
        </div>
      </div>

      <div className="flex-grow">
        <h4 className="text-xl font-bold text-slate-800 mb-8 leading-relaxed">
          {currentQ.content}
        </h4>

        {currentQ.type === 'choice' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {currentQ.options?.map((opt, i) => (
              <button
                key={i}
                disabled={showAnalysis}
                onClick={() => handleSubmit(opt)}
                className={`p-4 rounded-xl border-2 text-left transition-all font-medium ${
                  showAnalysis 
                    ? opt === currentQ.answer 
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : answers[currentIdx] === opt 
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : 'border-slate-100 text-slate-400'
                    : 'border-slate-200 hover:border-blue-500 hover:bg-blue-50'
                }`}
              >
                <span className="mr-3 opacity-50">{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <div className="mb-8">
            <div className="flex gap-4">
              <input 
                type="text"
                value={userAnswer}
                disabled={showAnalysis}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="请输入答案..."
                className="flex-grow p-4 rounded-xl border-2 border-slate-200 focus:border-blue-500 outline-none transition-all"
              />
              <button
                disabled={showAnalysis || !userAnswer}
                onClick={() => handleSubmit(userAnswer)}
                className="bg-blue-600 text-white px-6 rounded-xl font-bold disabled:opacity-50"
              >
                提交
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {showAnalysis && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className={`p-6 rounded-2xl mb-8 ${answers[currentIdx] === currentQ.answer ? 'bg-green-50 border border-green-100' : 'bg-red-50 border border-red-100'}`}
            >
              <div className="flex items-start gap-3">
                {answers[currentIdx] === currentQ.answer ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 mt-0.5" />
                )}
                <div>
                  <p className={`font-bold mb-1 ${answers[currentIdx] === currentQ.answer ? 'text-green-800' : 'text-red-800'}`}>
                    {answers[currentIdx] === currentQ.answer ? '回答正确！' : `回答错误。正确答案是：${currentQ.answer}`}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    <span className="font-bold">解析：</span>{currentQ.analysis}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showAnalysis && (
        <button 
          onClick={handleNext}
          className="w-full bg-slate-800 text-white py-4 rounded-xl font-bold hover:bg-slate-900 transition-all flex items-center justify-center gap-2"
        >
          {currentIdx === questions.length - 1 ? '查看结果' : '下一题'}
          <ChevronRight className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};

const WrongQuestionBook = ({ records, onClear }: { records: WrongRecord[], onClear: () => void }) => {
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [inferences, setInferences] = useState<Record<string, Question>>({});

  const categories = useMemo<Record<string, WrongRecord[]>>(() => {
    const map: Record<string, WrongRecord[]> = {};
    records.forEach(r => {
      const cat = r.question.category;
      if (!map[cat]) map[cat] = [];
      map[cat].push(r);
    });
    return map;
  }, [records]);

  const drawInference = async (record: WrongRecord) => {
    if (generatingId) return;
    setGeneratingId(record.id);
    
    try {
      const prompt = `基于以下小学六年级数学题目，生成一道类似的“举一反三”题目。
      原题：${record.question.content}
      知识点：${record.question.category}
      难度：${record.question.difficulty}
      
      请以 JSON 格式返回，包含字段：content (题目内容), type ('choice' or 'fill'), options (如果是选择题), answer (正确答案), analysis (解析)。
      要求：题目背景要贴近生活，数值要改变，但核心考察知识点一致。`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              content: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['choice', 'fill'] },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              answer: { type: Type.STRING },
              analysis: { type: Type.STRING }
            },
            required: ["content", "type", "answer", "analysis"]
          }
        }
      });

      const text = response.text;
      if (text) {
        const newQ = JSON.parse(text) as Question;
        setInferences(prev => ({ ...prev, [record.id]: newQ }));
      }
    } catch (error) {
      console.error("AI Generation failed:", error);
    } finally {
      setGeneratingId(null);
    }
  };

  if (records.length === 0) {
    return (
      <div className="glass p-12 rounded-3xl text-center">
        <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-6" />
        <h3 className="text-2xl font-bold mb-2">暂无错题</h3>
        <p className="text-slate-500">太棒了！继续保持，在练习中挑战自己吧。</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <p className="text-slate-500">共记录 <span className="font-bold text-blue-600">{records.length}</span> 道错题</p>
        <button onClick={onClear} className="text-sm text-red-500 hover:underline flex items-center gap-1">
          <RefreshCcw className="w-3 h-3" /> 清空错题本
        </button>
      </div>

      {(Object.entries(categories) as [string, WrongRecord[]][]).map(([cat, items]) => (
        <div key={cat} className="space-y-4">
          <h3 className="flex items-center gap-2 font-bold text-slate-800 text-lg">
            <div className="w-1 h-6 bg-blue-500 rounded-full" />
            {cat}
          </h3>
          <div className="grid grid-cols-1 gap-6">
            {items.map((r) => (
              <div key={r.id} className="glass p-6 rounded-2xl border-l-4 border-red-400">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    {new Date(r.timestamp).toLocaleString()}
                  </div>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-bold uppercase tracking-wider">
                    {r.question.difficulty}
                  </span>
                </div>
                <p className="font-medium text-slate-800 mb-4">{r.question.content}</p>
                <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                  <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                    <p className="text-red-400 text-[10px] font-bold uppercase mb-1">你的回答</p>
                    <p className="text-red-700 font-mono">{r.userAnswer || '(未填写)'}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-xl border border-green-100">
                    <p className="text-green-400 text-[10px] font-bold uppercase mb-1">正确答案</p>
                    <p className="text-green-700 font-mono">{r.question.answer}</p>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-3">
                  <button 
                    onClick={() => drawInference(r)}
                    disabled={!!generatingId}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-bold hover:bg-blue-700 transition-all disabled:opacity-50"
                  >
                    {generatingId === r.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                    举一反三
                  </button>
                </div>

                <AnimatePresence>
                  {inferences[r.id] && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-6 p-6 bg-blue-50 rounded-2xl border border-blue-100"
                    >
                      <h4 className="font-bold text-blue-800 mb-2 flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4" /> 巩固练习
                      </h4>
                      <p className="text-slate-700 mb-4">{inferences[r.id].content}</p>
                      {inferences[r.id].type === 'choice' && (
                        <div className="grid grid-cols-2 gap-2 mb-4">
                          {inferences[r.id].options?.map((opt: string, idx: number) => (
                            <div key={idx} className="p-2 bg-white rounded-lg border border-blue-200 text-xs text-slate-600">
                              {String.fromCharCode(65 + idx)}. {opt}
                            </div>
                          ))}
                        </div>
                      )}
                      <details className="cursor-pointer">
                        <summary className="text-xs text-blue-600 font-bold hover:underline">查看解析</summary>
                        <div className="mt-2 text-xs text-slate-500 leading-relaxed">
                          <p><span className="font-bold text-green-600">答案：</span>{inferences[r.id].answer}</p>
                          <p className="mt-1">{inferences[r.id].analysis}</p>
                        </div>
                      </details>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

interface ScenarioCardProps {
  key?: number;
  title: string;
  category: string;
  content: string;
  usage: string;
  idx: number;
}

const ScenarioCard = ({ title, category, content, usage, idx }: ScenarioCardProps) => (
  <motion.div 
    initial={{ opacity: 0, x: -20 }}
    whileInView={{ opacity: 1, x: 0 }}
    viewport={{ once: true }}
    transition={{ delay: idx * 0.05 }}
    className="glass p-6 rounded-2xl border-l-4 border-blue-500 relative overflow-hidden"
  >
    <div className="absolute top-0 right-0 p-4 opacity-10">
      <Info className="w-12 h-12" />
    </div>
    <div className="inline-block px-2 py-0.5 bg-blue-100 text-blue-600 rounded text-[10px] font-bold mb-2">
      {category}
    </div>
    <h3 className="text-lg font-bold mb-2 text-slate-800">{title}</h3>
    <p className="text-slate-600 mb-4 text-sm">{content}</p>
    <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
      <p className="text-xs text-blue-800">
        <span className="font-bold">💡 所以学这个有什么用？</span> {usage}
      </p>
    </div>
  </motion.div>
);

interface PitfallCardProps {
  key?: number;
  title: string;
  wrong: string;
  right: string;
  tip: string;
  idx: number;
}

const PitfallCard = ({ title, wrong, right, tip, idx }: PitfallCardProps) => (
  <motion.div 
    initial={{ opacity: 0, scale: 0.95 }}
    whileInView={{ opacity: 1, scale: 1 }}
    viewport={{ once: true }}
    transition={{ delay: idx * 0.1 }}
    className="glass p-6 rounded-2xl border-t-4 border-red-400"
  >
    <div className="flex items-center gap-2 mb-4">
      <AlertTriangle className="w-5 h-5 text-red-500" />
      <h3 className="font-bold text-slate-800">{title}</h3>
    </div>
    <div className="space-y-3 mb-4">
      <div className="flex items-center gap-3 text-sm">
        <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded font-bold">错误示范</span>
        <span className="font-mono line-through text-slate-400">{wrong}</span>
      </div>
      <div className="flex items-center gap-3 text-sm">
        <span className="px-2 py-0.5 bg-green-100 text-green-600 rounded font-bold">正确做法</span>
        <span className="font-mono font-bold text-slate-700">{right}</span>
      </div>
    </div>
    <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
      <p className="text-sm text-amber-800 italic">
        <span className="font-bold not-italic">📣 记忆口诀：</span> {tip}
      </p>
    </div>
  </motion.div>
);

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [wrongRecords, setWrongRecords] = useState<WrongRecord[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('math_wrong_questions');
    if (saved) setWrongRecords(JSON.parse(saved));
  }, []);

  const addWrongRecord = (record: WrongRecord) => {
    const updated = [record, ...wrongRecords];
    setWrongRecords(updated);
    localStorage.setItem('math_wrong_questions', JSON.stringify(updated));
  };

  const clearWrongRecords = () => {
    setWrongRecords([]);
    localStorage.removeItem('math_wrong_questions');
  };

  const tabs = [
    { label: "思维导图", icon: <Map className="w-4 h-4" /> },
    { label: "核心概念", icon: <Table className="w-4 h-4" /> },
    { label: "互动练习", icon: <Gamepad2 className="w-4 h-4" /> },
    { label: "错题本", icon: <BookMarked className="w-4 h-4" /> },
    { label: "生活场景", icon: <Lightbulb className="w-4 h-4" /> },
    { label: "避坑指南", icon: <AlertTriangle className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <header className="text-center mb-16">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-block px-4 py-1.5 bg-blue-100 text-blue-700 rounded-full text-sm font-bold mb-4"
        >
          人教版 · 六年级上册
        </motion.div>
        <h1 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 mb-4">
          数学学习宝典
        </h1>
        <p className="text-slate-500 text-lg max-w-2xl mx-auto">
          掌握核心体系，连接真实生活，避开常见陷阱。
        </p>
      </header>

      <nav className="flex flex-wrap justify-center gap-2 mb-12">
        {tabs.map((tab, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(i)}
            className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all ${
              activeTab === i 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>

      <main>
        <AnimatePresence mode="wait">
          {activeTab === 0 && (
            <motion.section 
              key="map"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SectionTitle icon={<Map />} color="bg-blue-500">思维导图（结构骨架）</SectionTitle>
              <MindMap />
            </motion.section>
          )}

          {activeTab === 1 && (
            <motion.section 
              key="concepts"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SectionTitle icon={<Table />} color="bg-green-500">核心概念速查表</SectionTitle>
              <ConceptTable />
            </motion.section>
          )}

          {activeTab === 2 && (
            <motion.section 
              key="quiz"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SectionTitle icon={<Gamepad2 />} color="bg-purple-500">互动练习小程序</SectionTitle>
              <QuizApp onWrongAnswer={addWrongRecord} />
            </motion.section>
          )}

          {activeTab === 3 && (
            <motion.section 
              key="wrong"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SectionTitle icon={<BookMarked />} color="bg-red-500">错题本（知识巩固）</SectionTitle>
              <WrongQuestionBook records={wrongRecords} onClear={clearWrongRecords} />
            </motion.section>
          )}

          {activeTab === 4 && (
            <motion.section 
              key="scenarios"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SectionTitle icon={<Lightbulb />} color="bg-amber-500">数学原来这么有用</SectionTitle>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {LIFE_SCENARIOS.map((s, i) => (
                  <ScenarioCard 
                    key={i} 
                    idx={i} 
                    title={s.title}
                    category={s.category}
                    content={s.content}
                    usage={s.usage}
                  />
                ))}
              </div>
            </motion.section>
          )}

          {activeTab === 5 && (
            <motion.section 
              key="pitfalls"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <SectionTitle icon={<AlertTriangle />} color="bg-red-500">易错点避坑指南</SectionTitle>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {PITFALLS.map((p, i) => (
                  <PitfallCard 
                    key={i} 
                    idx={i} 
                    title={p.title}
                    wrong={p.wrong}
                    right={p.right}
                    tip={p.tip}
                  />
                ))}
              </div>
              <div className="mt-12 p-8 bg-slate-900 text-white rounded-3xl relative overflow-hidden">
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Info className="text-blue-400" />
                    考试丢分重灾区
                  </h3>
                  <ul className="space-y-3 text-slate-300">
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2" />
                      <span><strong className="text-white">单位换算：</strong> 面积单位（cm² 到 m²）进率是 10000，千万别写成 100！</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2" />
                      <span><strong className="text-white">解方程：</strong> 记得写“解”，等号要对齐，最后要检验。</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2" />
                      <span><strong className="text-white">圆的计算：</strong> 结果如果要求保留两位小数，π 取 3.14，计算要细心。</span>
                    </li>
                  </ul>
                </div>
                <div className="absolute -bottom-12 -right-12 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-24 pt-8 border-t border-slate-200 text-center text-slate-400 text-sm">
        <p>© 2026 六年级数学学习宝典 · 助你轻松拿高分</p>
      </footer>
    </div>
  );
}
