import Seo from '../../components/Seo'
import Link from 'next/link'
import { motion } from 'framer-motion'
import GreetingLottie from '../../components/displaylottie'
import styles from '../../styles/socialIconLanding.module.css'
import Image from 'next/image'
import { useEffect } from 'react'
import { siJudging, siRewardTiers, useSiPointsConfig } from '../../lib/socialIcon'
// import Anwesha_text from "../images/Anwesha_text.png";

export default function SocialIcon() {
    // Points and tiers come from the Social Icon points config (editable in the admin panel).
    const pointsConfig = useSiPointsConfig()
    const judging = siJudging(pointsConfig)
    const rewardTiers = siRewardTiers(pointsConfig)
    useEffect(() => {
        // Applying on mount
        document.body.style.overflowX = 'hidden'
        // Applying on unmount
        return () => {
            document.body.style.overflowX = 'visible'
        }
    }, [])
    return (
        <div className={styles.campusamb_body}>
            <Seo
                title="Social Icon Program | Anwesha 2027, IIT Patna"
                description="Become a Social Icon of Anwesha 2027, the annual fest of IIT Patna. Spread the word on social media, earn points and win rewards."
                path="/social-icon"
            />
            {/* <div style={{ height: '100px' }}></div> */}
            <div className={styles.anwesha_bg_img}>
                <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                >
                    <div className={styles.anwesha_text}>
                        <Image
                            className={styles.anwesha_img}
                            src="/ca_anwesha_logo.svg"
                            width={400}
                            height={100}
                            alt="Anwesha logo"
                        />
                    </div>
                </motion.div>
                <motion.div
                    className={styles.hero_text}
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                >
                    <span className={styles.bgText}>SOCIAL ICON</span>
                    <span className={styles.bgText_small}>PROGRAM</span>

                    <div style={{ display: 'flex', height: '100px' }}>
                                                <motion.div
                            className={styles.btn_register}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.8 }}
                        >
                            <Link
                                href="/social-icon/register"
                                className={styles.btn_text}
                            >
                                Register
                            </Link>
                        </motion.div>

                        {/* <div
                            className={styles.btn_register}
                            whileHover={{ scale: 1.2 }}
                            whileTap={{ scale: 0.8 }}
                        > */}
                        <motion.div
                            className={styles.btn_register}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.8 }}
                        >
                            <Link
                                href="/social-icon/leaderboard"
                                className={styles.btn_text}
                            >
                                Leaderboard
                            </Link>
                        </motion.div>
                        {/* </div> */}
                        <motion.div
                            className={styles.btn_register}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.8 }}
                        >
                            <Link href="/social-icon/dashboard" className={styles.btn_text}>
                                Dashboard
                            </Link>
                        </motion.div>
                    </div>
                </motion.div>
            </div>
            <section className={styles.rulebook_section}>
                <div className={styles.responsibilities}>
                    <h1 className={styles.rulebook_text_heading}>
                        Responsibilities
                    </h1>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0, x: '-100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets4.lottiefiles.com/packages/lf20_gegs7als.json" />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                {' '}
                                Increase footfall from the college
                            </h2>
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                {' '}
                                Increase the registration from the college
                            </h2>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: '100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets1.lottiefiles.com/packages/lf20_tpa51dr0.json" />
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets4.lottiefiles.com/packages/lf20_l2l6hr2l.json" />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Social Media and Publicity
                            </h2>
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Hospitality: Facilitate campus visits and
                                auditions for Anwesha Team
                            </h2>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: '100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets4.lottiefiles.com/packages/lf20_e9zwg7jb.json" />
                        </motion.div>
                    </div>
                </div>

                {/* Perks */}
                <div className={styles.responsibilities}>
                    <h1 className={styles.rulebook_text_heading}>Perks</h1>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0, x: '-100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets3.lottiefiles.com/packages/lf20_0zv8teye.json" />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Selfie with celebs
                            </h2>
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Social Icon Certificate
                            </h2>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: '100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets9.lottiefiles.com/packages/lf20_rrvu3zea.json" />
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0, x: '-100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets6.lottiefiles.com/packages/lf20_gn0tojcq.json" />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Social Icon Merchandise
                            </h2>
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Free Anwesha tickets and goodies
                            </h2>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: '100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets9.lottiefiles.com/packages/lf20_n0jeixzn.json" />
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0, x: '-100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets8.lottiefiles.com/packages/lf20_yzsAKLdwYm.json" />
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Learn management skills and interaction with
                                talented people
                            </h2>
                        </motion.div>
                    </div>

                    <div className={styles.lottie_row}>
                        <motion.div
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                        >
                            <h2 className={styles.lottie_text}>
                                Top 3 Social Icons&#39; names will feature on Anwesha social
                                media handles
                            </h2>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, x: '100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets6.lottiefiles.com/packages/lf20_tduixm8u.json" />
                        </motion.div>
                    </div>
                </div>

                {/* Judging Criteria */}
                <div className={styles.responsibilities}>
                    <h1 className={styles.rulebook_text_heading}>
                        Judging Criteria
                    </h1>
                    <div className={styles.lottie_row_judging}>
                        <motion.div
                            initial={{ opacity: 0, x: '-100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets9.lottiefiles.com/packages/lf20_LDP1qTExIJ.json" />
                        </motion.div>
                        <motion.table
                            className={styles.points_table}
                            initial={{ opacity: 0, x: '100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                        >
                            <tbody>
                                <tr>
                                    <th className={styles.table_heading}>
                                        Condition
                                    </th>
                                    <th className={styles.table_heading}>
                                        Points
                                    </th>
                                </tr>
                                {judging.map((row) => (
                                    <tr key={row.condition}>
                                        <td className={styles.tablecol1}>
                                            {row.condition}
                                        </td>
                                        <td className={styles.tablecol2}>
                                            {row.points}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </motion.table>
                    </div>
                </div>
                {/* Rewards */}
                <div className={styles.responsibilities}>
                    <h1 className={styles.rulebook_text_heading}>Rewards</h1>
                    <div className={styles.lottie_row}>
                        <div>
                            <motion.h3
                                initial={{ opacity: 0, x: '-100%' }}
                                whileInView={{ opacity: 1, x: '0%' }}
                                transition={{ duration: 0.3 }}
                                className={styles.reward_heading}
                            >
                                Best Social Icon
                            </motion.h3>
                            <motion.h4
                                initial={{ opacity: 0, x: '-100%' }}
                                whileInView={{ opacity: 1, x: '0%' }}
                                transition={{ duration: 0.3 }}
                                className={styles.reward_desc}
                            >
                                Best Social Icon sash + Hoodie + surprise gifts
                            </motion.h4>
                            <motion.h3
                                initial={{ opacity: 0, x: '-100%' }}
                                whileInView={{ opacity: 1, x: '0%' }}
                                transition={{ duration: 0.3 }}
                                className={styles.reward_heading}
                            >
                                Top 5 Social Icons
                            </motion.h3>
                            <motion.h4
                                initial={{ opacity: 0, x: '-100%' }}
                                whileInView={{ opacity: 1, x: '0%' }}
                                transition={{ duration: 0.3 }}
                                className={styles.reward_desc}
                            >
                                Appreciation on social Media Handles + surprise
                                gifts
                            </motion.h4>
                            <motion.h3
                                initial={{ opacity: 0, x: '-100%' }}
                                whileInView={{ opacity: 1, x: '0%' }}
                                transition={{ duration: 0.3 }}
                                className={styles.reward_heading}
                            >
                                Top 10 Social Icons
                            </motion.h3>
                            <motion.h4
                                initial={{ opacity: 0, x: '-100%' }}
                                whileInView={{ opacity: 1, x: '0%' }}
                                transition={{ duration: 0.3 }}
                                className={styles.reward_desc}
                            >
                                Suitable prizes
                            </motion.h4>
                            {rewardTiers.map((t) => (
                                <motion.div
                                    key={t.tier}
                                    initial={{ opacity: 0, x: '-100%' }}
                                    whileInView={{ opacity: 1, x: '0%' }}
                                    transition={{ duration: 0.3 }}
                                >
                                    <h3 className={styles.reward_heading}>
                                        {t.tier} ({t.threshold}xp)
                                    </h3>
                                    <h4 className={styles.reward_desc}>
                                        {t.perks.join(' + ')}
                                    </h4>
                                </motion.div>
                            ))}
                        </div>
                        <motion.div
                            initial={{ opacity: 0, x: '-100%' }}
                            whileInView={{ opacity: 1, x: '0%' }}
                            transition={{ duration: 0.3 }}
                            className={styles.lottie_container}
                        >
                            <GreetingLottie animationPath="https://assets4.lottiefiles.com/private_files/lf30_a4mKwA.json" />
                        </motion.div>
                    </div>
                </div>
            </section>
            {/* <Footer/> */}
        </div>
    )
}
