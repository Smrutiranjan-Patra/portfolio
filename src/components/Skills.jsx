import "./Skills.css";
import { portfolio } from "../data/portfolio";
import { SectionHead } from "./SectionHead";
import { Reveal } from "./Reveal";

const folderName = (group) =>
  group
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const SkillIcon = ({ skill }) => {
  if (skill.icon) {
    return <img src={skill.icon} alt="" width="18" height="18" loading="lazy" decoding="async" />;
  }
  if (skill.iconComponent) {
    const Icon = skill.iconComponent;
    return <Icon style={{ color: skill.iconColor }} />;
  }
  return <span className="skill-initial">{skill.name.slice(0, 2)}</span>;
};

export const Skills = () => {
  const { skills, skillsSection, skillGroupNotes, sections } = portfolio;
  const groups = Object.entries(
    skills.reduce((acc, skill) => {
      (acc[skill.group] ||= []).push(skill);
      return acc;
    }, {})
  );

  return (
    <section id={sections.skills.id} className="section container" aria-labelledby="skills-title">
      <SectionHead
        id="skills-title"
        command={sections.skills.command}
        title={skillsSection.headline}
        lede={skillsSection.subheadline}
      />

      <ul className="skill-groups">
        {groups.map(([group, items], index) => (
          <Reveal as="li" key={group} delay={(index % 3) * 80} className="skill-group glass">
            <h3 className="skill-group-name">
              <span className="skill-tree" aria-hidden="true">
                ├──{" "}
              </span>
              <span className="accent">{folderName(group)}/</span>
            </h3>
            {skillGroupNotes[group] && <p className="skill-note comment"># {skillGroupNotes[group]}</p>}
            <ul className="skill-list" aria-label={group}>
              {items.map((skill) => (
                <li key={skill.name} className="skill">
                  <span className="skill-icon" aria-hidden="true">
                    <SkillIcon skill={skill} />
                  </span>
                  {skill.name}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </ul>
    </section>
  );
};
